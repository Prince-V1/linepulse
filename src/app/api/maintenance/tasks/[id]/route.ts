import {
  apiError,
  apiOk,
  parseJsonBody,
  recordAuditLog,
  requireApiAuth,
  validateUuid,
} from "@/lib/api/handler";
import { maintenanceTaskCompleteSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const idCheck = validateUuid(id, "maintenance task ID");
  if (!idCheck.ok) return idCheck.response;

  const auth = await requireApiAuth(request, {
    roles: ["owner", "supervisor", "technician"],
    rateLimitBucket: "maintenance:task",
    maxRequests: 40,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, maintenanceTaskCompleteSchema);
  if (!parsed.ok) return parsed.response;

  const v = parsed.data;
  const updateFields: Record<string, unknown> = {
    status: v.status,
    completion_notes: v.completion_notes,
    checklist_results: v.checklist_results,
  };

  if (v.status === "completed") {
    updateFields.completed_at = new Date().toISOString();
    updateFields.completed_by = auth.ctx.userId;
    if (v.actual_duration_minutes !== undefined) {
      updateFields.actual_duration_minutes = v.actual_duration_minutes;
    }
  }

  const { data: updated, error } = await auth.supabase
    .from("maintenance_tasks")
    .update(updateFields)
    .eq("id", idCheck.id)
    .eq("organization_id", auth.ctx.organizationId)
    .select("*")
    .maybeSingle();

  if (error) return apiError(error.message, 400);
  if (!updated) return apiError("Maintenance task not found", 404);

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action: `maintenance_task.${v.status}`,
    entityType: "maintenance_task",
    entityId: idCheck.id,
    metadata: { status: v.status },
  });

  return apiOk({ task: updated });
}
