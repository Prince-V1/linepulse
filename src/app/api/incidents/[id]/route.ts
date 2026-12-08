import { canExecuteRepairs, canManageIncidents } from "@/lib/auth/context";
import {
  apiError,
  apiOk,
  parseJsonBody,
  recordAuditLog,
  requireApiAuth,
  validateUuid,
} from "@/lib/api/handler";
import { incidentUpdateSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const idCheck = validateUuid(id, "incident ID");
  if (!idCheck.ok) return idCheck.response;

  const auth = await requireApiAuth(request, {
    rateLimitBucket: "incidents:update",
    maxRequests: 40,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, incidentUpdateSchema);
  if (!parsed.ok) return parsed.response;

  const { data: current } = await auth.supabase
    .from("incidents")
    .select("*, machines(name, machine_code)")
    .eq("id", idCheck.id)
    .eq("organization_id", auth.ctx.organizationId)
    .maybeSingle();

  if (!current) {
    return apiError("Incident not found", 404);
  }

  const isManager = canManageIncidents(auth.ctx.role);
  const isAssignedTech =
    auth.ctx.role === "technician" && current.assigned_to === auth.ctx.userId;
  const v = parsed.data;

  const isCommentOnly =
    v.status === undefined &&
    v.priority === undefined &&
    v.assigned_to === undefined &&
    v.diagnosis_notes === undefined &&
    v.resolution_notes === undefined &&
    Boolean(v.note);

  if (isCommentOnly) {
    if (v.is_internal && !canExecuteRepairs(auth.ctx.role)) {
      return apiError(
        "Only technicians, supervisors, and owners can post internal notes",
        403
      );
    }

    const { error: actErr } = await auth.supabase.from("incident_activity").insert({
      organization_id: auth.ctx.organizationId,
      incident_id: idCheck.id,
      actor_id: auth.ctx.userId,
      action_type: v.is_internal ? "internal_note" : "comment",
      note: v.note!,
      is_internal: Boolean(v.is_internal),
      photo_path: v.photo_path || null,
    });

    if (actErr) return apiError(actErr.message, 400);
    return apiOk({ ok: true });
  }

  if (!isManager && !isAssignedTech) {
    return apiError("You are not authorized to modify this incident.", 403);
  }
  if (!isManager && (v.priority !== undefined || v.assigned_to !== undefined)) {
    return apiError(
      "Only supervisors and owners can reassign or change priority.",
      403
    );
  }
  if (
    !isManager &&
    ["resolved", "closed"].includes(current.status) &&
    v.status &&
    !["resolved", "closed"].includes(v.status)
  ) {
    return apiError(
      "Only supervisors and owners can reopen resolved incidents.",
      403
    );
  }

  const updateFields: Record<string, unknown> = {};
  if (v.priority !== undefined) updateFields.priority = v.priority;
  if (v.assigned_to !== undefined) {
    updateFields.assigned_to = v.assigned_to;
    if (
      v.assigned_to &&
      !v.status &&
      ["reported", "acknowledged"].includes(current.status)
    ) {
      updateFields.status = "assigned";
    }
  }
  if (v.status !== undefined) updateFields.status = v.status;
  if (v.diagnosis_notes !== undefined)
    updateFields.diagnosis_notes = v.diagnosis_notes;
  if (v.resolution_notes !== undefined)
    updateFields.resolution_notes = v.resolution_notes;
  if (v.reopen_reason !== undefined)
    updateFields.reopen_reason = v.reopen_reason;

  if (Object.keys(updateFields).length === 0) {
    return apiOk({ incident: current });
  }

  const { data: updated, error: upErr } = await auth.supabase
    .from("incidents")
    .update(updateFields)
    .eq("id", idCheck.id)
    .eq("organization_id", auth.ctx.organizationId)
    .select("*")
    .single();

  if (upErr) return apiError(upErr.message, 400);

  const nextStatus = updated.status;
  await auth.supabase.from("incident_activity").insert({
    organization_id: auth.ctx.organizationId,
    incident_id: idCheck.id,
    actor_id: auth.ctx.userId,
    action_type:
      nextStatus !== current.status ? "status_change" : "incident_updated",
    from_status: current.status,
    to_status: nextStatus,
    note:
      v.note ||
      (v.reopen_reason
        ? `Reopened: ${v.reopen_reason}`
        : nextStatus !== current.status
          ? `Status changed from ${current.status} to ${nextStatus}`
          : "Incident details updated"),
    is_internal: Boolean(v.is_internal),
    photo_path: v.photo_path || null,
  });

  if (
    v.assigned_to &&
    v.assigned_to !== current.assigned_to &&
    v.assigned_to !== auth.ctx.userId
  ) {
    await auth.supabase.from("notifications").insert({
      organization_id: auth.ctx.organizationId,
      user_id: v.assigned_to,
      type: "technician_assigned",
      title: `Assigned Incident ${current.incident_code}`,
      message: `${current.machines?.machine_code || "Machine"} — ${current.title}`,
      entity_type: "incident",
      entity_id: idCheck.id,
      action_url: `/incidents/${idCheck.id}`,
    });
  }

  if (
    nextStatus !== current.status &&
    current.reported_by &&
    current.reported_by !== auth.ctx.userId
  ) {
    await auth.supabase.from("notifications").insert({
      organization_id: auth.ctx.organizationId,
      user_id: current.reported_by,
      type: "incident_status_updated",
      title: `${current.incident_code} is now ${nextStatus.replace("_", " ")}`,
      message: current.title,
      entity_type: "incident",
      entity_id: idCheck.id,
      action_url: `/incidents/${idCheck.id}`,
    });
  }

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action: "incident.updated",
    entityType: "incident",
    entityId: idCheck.id,
    metadata: updateFields,
  });

  return apiOk({ incident: updated });
}
