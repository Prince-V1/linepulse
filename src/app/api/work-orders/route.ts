import {
  apiError,
  apiOk,
  parseJsonBody,
  recordAuditLog,
  requireApiAuth,
} from "@/lib/api/handler";
import { workOrderCreateSchema } from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("work_orders")
    .select("*, machines(id, name, machine_code, factory_location)")
    .eq("organization_id", auth.ctx.organizationId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return apiError(error.message, 400);
  return apiOk({ workOrders: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request, {
    roles: ["owner", "supervisor"],
    rateLimitBucket: "work-orders:create",
    maxRequests: 30,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, workOrderCreateSchema);
  if (!parsed.ok) return parsed.response;

  const v = parsed.data;
  const { data: created, error } = await auth.supabase
    .from("work_orders")
    .insert({
      organization_id: auth.ctx.organizationId,
      machine_id: v.machine_id,
      incident_id: v.incident_id || null,
      maintenance_task_id: v.maintenance_task_id || null,
      assigned_to: v.assigned_to || null,
      created_by: auth.ctx.userId,
      priority: v.priority,
      status: "open",
      title: v.title,
      task_description: v.task_description,
      due_date: v.due_date ? new Date(v.due_date).toISOString() : null,
      estimated_duration_minutes: v.estimated_duration_minutes,
    })
    .select("*, machines(id, name, machine_code, factory_location)")
    .single();

  if (error) return apiError(error.message, 400);

  if (v.assigned_to && v.assigned_to !== auth.ctx.userId) {
    await auth.supabase.from("notifications").insert({
      organization_id: auth.ctx.organizationId,
      user_id: v.assigned_to,
      type: "work_order_assigned",
      title: `Work Order ${created.work_order_number}`,
      message: `${created.machines?.machine_code || "Machine"} — ${created.title}`,
      entity_type: "work_order",
      entity_id: created.id,
      action_url: "/work-orders",
    });
  }

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action: "work_order.created",
    entityType: "work_order",
    entityId: created.id,
    metadata: {
      work_order_number: created.work_order_number,
      priority: created.priority,
    },
  });

  return apiOk({ workOrder: created }, 201);
}
