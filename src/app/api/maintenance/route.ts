import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canManageIncidents, getAuthContext } from "@/lib/auth/context";
import { maintenanceScheduleCreateSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const supabase = await createClient();

  // Optional sync trigger
  if (body && body.action === "sync") {
    const { data: count, error } = await supabase.rpc("sync_maintenance_tasks", {
      p_org_id: ctx.organizationId,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ generatedCount: count ?? 0 });
  }

  if (!canManageIncidents(ctx.role)) {
    return NextResponse.json(
      { error: "Only owners and supervisors can create maintenance schedules" },
      { status: 403 }
    );
  }

  const parsed = maintenanceScheduleCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid maintenance schedule" },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const { data: schedule, error } = await supabase
    .from("maintenance_schedules")
    .insert({
      organization_id: ctx.organizationId,
      machine_id: v.machine_id,
      assigned_to: v.assigned_to || null,
      title: v.title,
      description: v.description,
      frequency: v.frequency,
      interval_days: v.interval_days,
      estimated_duration_minutes: v.estimated_duration_minutes,
      next_due_at: new Date(v.next_due_at).toISOString(),
      created_by: ctx.userId,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (v.checklist_items.length > 0) {
    const checklistRows = v.checklist_items.map((item, idx) => ({
      organization_id: ctx.organizationId!,
      schedule_id: schedule.id,
      item_order: idx + 1,
      step_title: item.step_title,
      instructions: item.instructions,
      is_required: item.is_required,
    }));
    await supabase.from("maintenance_checklists").insert(checklistRows);
  }

  // Also run DB recurrence sync so tasks within 14 days appear immediately
  await supabase.rpc("sync_maintenance_tasks", { p_org_id: ctx.organizationId });

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_id: ctx.userId,
    action: "maintenance_schedule.created",
    entity_type: "maintenance_schedule",
    entity_id: schedule.id,
    metadata: { title: schedule.title, frequency: schedule.frequency },
  });

  return NextResponse.json({ schedule }, { status: 201 });
}
