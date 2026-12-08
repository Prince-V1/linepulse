import { canManageIncidents } from "@/lib/auth/context";
import {
  apiError,
  apiOk,
  parseJsonBody,
  recordAuditLog,
  requireApiAuth,
  validateUuid,
} from "@/lib/api/handler";
import { workOrderUpdateSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const idCheck = validateUuid(id, "work order ID");
  if (!idCheck.ok) return idCheck.response;

  const auth = await requireApiAuth(request, {
    rateLimitBucket: "work-orders:update",
    maxRequests: 40,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, workOrderUpdateSchema);
  if (!parsed.ok) return parsed.response;

  const { data: current } = await auth.supabase
    .from("work_orders")
    .select("*")
    .eq("id", idCheck.id)
    .eq("organization_id", auth.ctx.organizationId)
    .maybeSingle();

  if (!current) return apiError("Work order not found", 404);

  const isManager = canManageIncidents(auth.ctx.role);
  const isAssignedTech =
    auth.ctx.role === "technician" && current.assigned_to === auth.ctx.userId;
  if (!isManager && !isAssignedTech) {
    return apiError("Not authorized to update this work order", 403);
  }

  const v = parsed.data;
  if (!isManager && (v.assigned_to !== undefined || v.priority !== undefined)) {
    return apiError(
      "Only owners and supervisors can reassign or reprioritize work orders",
      403
    );
  }

  const updateFields: Record<string, unknown> = {};
  if (v.priority !== undefined) updateFields.priority = v.priority;
  if (v.assigned_to !== undefined) updateFields.assigned_to = v.assigned_to;
  if (v.repair_notes !== undefined) updateFields.repair_notes = v.repair_notes;
  if (v.completion_photo_path !== undefined)
    updateFields.completion_photo_path = v.completion_photo_path;
  if (v.actual_duration_minutes !== undefined)
    updateFields.actual_duration_minutes = v.actual_duration_minutes;

  if (v.status !== undefined) {
    updateFields.status = v.status;
    if (v.status === "accepted" && !current.accepted_at) {
      updateFields.accepted_at = new Date().toISOString();
    }
    if (v.status === "in_progress" && !current.started_at) {
      updateFields.started_at = new Date().toISOString();
    }
    if (v.status === "completed") {
      updateFields.completed_at = new Date().toISOString();
      if (
        v.actual_duration_minutes === undefined &&
        current.actual_duration_minutes === null
      ) {
        const startTime = current.started_at
          ? new Date(current.started_at).getTime()
          : new Date(current.created_at).getTime();
        updateFields.actual_duration_minutes = Math.max(
          1,
          Math.round((Date.now() - startTime) / 60000)
        );
      }
    }
  }

  const { data: updated, error } = await auth.supabase
    .from("work_orders")
    .update(updateFields)
    .eq("id", idCheck.id)
    .eq("organization_id", auth.ctx.organizationId)
    .select("*, machines(id, name, machine_code, factory_location)")
    .single();

  if (error) return apiError(error.message, 400);

  if (updated.incident_id && v.status === "in_progress") {
    await auth.supabase
      .from("incidents")
      .update({ status: "in_progress" })
      .eq("id", updated.incident_id)
      .eq("organization_id", auth.ctx.organizationId)
      .in("status", ["reported", "acknowledged", "assigned"]);
  }

  if (v.status === "completed") {
    if (updated.incident_id) {
      await auth.supabase
        .from("incidents")
        .update({
          status: "resolved",
          resolution_notes:
            updated.repair_notes || "Resolved via work order completion.",
        })
        .eq("id", updated.incident_id)
        .eq("organization_id", auth.ctx.organizationId);
    }

    const { data: managers } = await auth.supabase
      .from("organization_members")
      .select("user_id")
      .eq("organization_id", auth.ctx.organizationId)
      .eq("is_active", true)
      .in("role", ["owner", "supervisor"]);

    if (managers && managers.length > 0) {
      const rows = managers
        .filter((m) => m.user_id !== auth.ctx.userId)
        .map((m) => ({
          organization_id: auth.ctx.organizationId,
          user_id: m.user_id,
          type: "work_order_completed",
          title: `Completed ${updated.work_order_number}`,
          message: `${updated.machines?.machine_code || "Machine"} — ${updated.title}`,
          entity_type: "work_order",
          entity_id: updated.id,
          action_url: "/work-orders",
        }));
      if (rows.length > 0) {
        await auth.supabase.from("notifications").insert(rows);
      }
    }
  }

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action: "work_order.updated",
    entityType: "work_order",
    entityId: idCheck.id,
    metadata: updateFields,
  });

  return apiOk({ workOrder: updated });
}
