import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canManageIncidents, getAuthContext } from "@/lib/auth/context";
import { workOrderCreateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("work_orders")
    .select("*, machines(id, name, machine_code, factory_location)")
    .eq("organization_id", ctx.organizationId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ workOrders: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageIncidents(ctx.role)) {
    return NextResponse.json(
      { error: "Only owners and supervisors can create work orders" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = workOrderCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid work order data" },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const supabase = await createClient();

  const { data: created, error } = await supabase
    .from("work_orders")
    .insert({
      organization_id: ctx.organizationId,
      machine_id: v.machine_id,
      incident_id: v.incident_id || null,
      maintenance_task_id: v.maintenance_task_id || null,
      assigned_to: v.assigned_to || null,
      created_by: ctx.userId,
      priority: v.priority,
      status: "open",
      title: v.title,
      task_description: v.task_description,
      due_date: v.due_date ? new Date(v.due_date).toISOString() : null,
      estimated_duration_minutes: v.estimated_duration_minutes,
    })
    .select("*, machines(id, name, machine_code, factory_location)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (v.assigned_to && v.assigned_to !== ctx.userId) {
    await supabase.from("notifications").insert({
      organization_id: ctx.organizationId,
      user_id: v.assigned_to,
      type: "work_order_assigned",
      title: `Work Order ${created.work_order_number}`,
      message: `${created.machines?.machine_code || "Machine"} — ${created.title}`,
      entity_type: "work_order",
      entity_id: created.id,
      action_url: "/work-orders",
    });
  }

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_id: ctx.userId,
    action: "work_order.created",
    entity_type: "work_order",
    entity_id: created.id,
    metadata: {
      work_order_number: created.work_order_number,
      priority: created.priority,
    },
  });

  return NextResponse.json({ workOrder: created }, { status: 201 });
}
