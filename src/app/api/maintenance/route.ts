import { canManageIncidents } from "@/lib/auth/context";
import {
  apiError,
  apiOk,
  recordAuditLog,
  requireApiAuth,
} from "@/lib/api/handler";
import { syncMaintenanceIfStale } from "@/lib/maintenance/sync";
import { maintenanceScheduleCreateSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const auth = await requireApiAuth(request, {
    rateLimitBucket: "maintenance:write",
    maxRequests: 25,
  });
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  if (body && typeof body === "object" && "action" in body && body.action === "sync") {
    const generatedCount = await syncMaintenanceIfStale(
      auth.supabase,
      auth.ctx.organizationId,
      true
    );
    return apiOk({ generatedCount });
  }

  if (!canManageIncidents(auth.ctx.role)) {
    return apiError(
      "Only owners and supervisors can create maintenance schedules",
      403
    );
  }

  const parsed = maintenanceScheduleCreateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message ?? "Invalid maintenance schedule",
      400
    );
  }

  const v = parsed.data;
  const { data: schedule, error } = await auth.supabase
    .from("maintenance_schedules")
    .insert({
      organization_id: auth.ctx.organizationId,
      machine_id: v.machine_id,
      assigned_to: v.assigned_to || null,
      title: v.title,
      description: v.description,
      frequency: v.frequency,
      interval_days: v.interval_days,
      estimated_duration_minutes: v.estimated_duration_minutes,
      next_due_at: new Date(v.next_due_at).toISOString(),
      created_by: auth.ctx.userId,
    })
    .select("*")
    .single();

  if (error) return apiError(error.message, 400);

  if (v.checklist_items.length > 0) {
    const checklistRows = v.checklist_items.map((item, idx) => ({
      organization_id: auth.ctx.organizationId,
      schedule_id: schedule.id,
      item_order: idx + 1,
      step_title: item.step_title,
      instructions: item.instructions,
      is_required: item.is_required,
    }));
    await auth.supabase.from("maintenance_checklists").insert(checklistRows);
  }

  await syncMaintenanceIfStale(auth.supabase, auth.ctx.organizationId, true);

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action: "maintenance_schedule.created",
    entityType: "maintenance_schedule",
    entityId: schedule.id,
    metadata: { title: schedule.title, frequency: schedule.frequency },
  });

  return apiOk({ schedule }, 201);
}
