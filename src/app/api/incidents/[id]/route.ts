import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  canExecuteRepairs,
  canManageIncidents,
  getAuthContext,
} from "@/lib/auth/context";
import { incidentUpdateSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = incidentUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid incident update" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("incidents")
    .select("*, machines(name, machine_code)")
    .eq("id", id)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  if (!current) {
    return NextResponse.json({ error: "Incident not found" }, { status: 404 });
  }

  const isManager = canManageIncidents(ctx.role);
  const isAssignedTech =
    ctx.role === "technician" && current.assigned_to === ctx.userId;

  const v = parsed.data;

  // Comment-only update is allowed for org members if not internal
  if (
    v.status === undefined &&
    v.priority === undefined &&
    v.assigned_to === undefined &&
    v.diagnosis_notes === undefined &&
    v.resolution_notes === undefined &&
    v.note
  ) {
    if (v.is_internal && !canExecuteRepairs(ctx.role)) {
      return NextResponse.json(
        { error: "Only technicians, supervisors, and owners can post internal notes" },
        { status: 403 }
      );
    }

    const { error: actErr } = await supabase.from("incident_activity").insert({
      organization_id: ctx.organizationId,
      incident_id: id,
      actor_id: ctx.userId,
      action_type: v.is_internal ? "internal_note" : "comment",
      note: v.note,
      is_internal: Boolean(v.is_internal),
      photo_path: v.photo_path || null,
    });
    if (actErr) {
      return NextResponse.json({ error: actErr.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  if (!isManager && !isAssignedTech) {
    return NextResponse.json(
      { error: "You are not authorized to modify this incident." },
      { status: 403 }
    );
  }

  // Supervisors/owners can change priority & assigned_to; technicians cannot reassign or reopen closed incidents
  if (!isManager && (v.priority !== undefined || v.assigned_to !== undefined)) {
    return NextResponse.json(
      { error: "Only supervisors and owners can reassign or change priority." },
      { status: 403 }
    );
  }

  if (
    !isManager &&
    ["resolved", "closed"].includes(current.status) &&
    v.status &&
    !["resolved", "closed"].includes(v.status)
  ) {
    return NextResponse.json(
      { error: "Only supervisors and owners can reopen resolved incidents." },
      { status: 403 }
    );
  }

  const updateFields: Record<string, unknown> = {};
  if (v.priority !== undefined) updateFields.priority = v.priority;
  if (v.assigned_to !== undefined) {
    updateFields.assigned_to = v.assigned_to;
    if (v.assigned_to && !v.status && ["reported", "acknowledged"].includes(current.status)) {
      updateFields.status = "assigned";
    }
  }
  if (v.status !== undefined) updateFields.status = v.status;
  if (v.diagnosis_notes !== undefined) updateFields.diagnosis_notes = v.diagnosis_notes;
  if (v.resolution_notes !== undefined) updateFields.resolution_notes = v.resolution_notes;
  if (v.reopen_reason !== undefined) updateFields.reopen_reason = v.reopen_reason;

  if (Object.keys(updateFields).length > 0) {
    const { data: updated, error: upErr } = await supabase
      .from("incidents")
      .update(updateFields)
      .eq("id", id)
      .eq("organization_id", ctx.organizationId)
      .select("*")
      .single();

    if (upErr) {
      return NextResponse.json({ error: upErr.message }, { status: 400 });
    }

    const nextStatus = updated.status;
    await supabase.from("incident_activity").insert({
      organization_id: ctx.organizationId,
      incident_id: id,
      actor_id: ctx.userId,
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

    // Notify newly assigned technician
    if (
      v.assigned_to &&
      v.assigned_to !== current.assigned_to &&
      v.assigned_to !== ctx.userId
    ) {
      await supabase.from("notifications").insert({
        organization_id: ctx.organizationId,
        user_id: v.assigned_to,
        type: "technician_assigned",
        title: `Assigned Incident ${current.incident_code}`,
        message: `${current.machines?.machine_code || "Machine"} — ${current.title}`,
        entity_type: "incident",
        entity_id: id,
        action_url: `/incidents/${id}`,
      });
    }

    // Notify reporter when status changes
    if (
      nextStatus !== current.status &&
      current.reported_by &&
      current.reported_by !== ctx.userId
    ) {
      await supabase.from("notifications").insert({
        organization_id: ctx.organizationId,
        user_id: current.reported_by,
        type: "incident_status_updated",
        title: `${current.incident_code} is now ${nextStatus.replace("_", " ")}`,
        message: current.title,
        entity_type: "incident",
        entity_id: id,
        action_url: `/incidents/${id}`,
      });
    }

    await supabase.from("audit_logs").insert({
      organization_id: ctx.organizationId,
      actor_id: ctx.userId,
      action: "incident.updated",
      entity_type: "incident",
      entity_id: id,
      metadata: updateFields,
    });

    return NextResponse.json({ incident: updated });
  }

  return NextResponse.json({ incident: current });
}
