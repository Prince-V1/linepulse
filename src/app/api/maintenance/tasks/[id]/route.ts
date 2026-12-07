import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canExecuteRepairs, getAuthContext } from "@/lib/auth/context";
import { maintenanceTaskCompleteSchema } from "@/lib/validation/schemas";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canExecuteRepairs(ctx.role)) {
    return NextResponse.json(
      { error: "Only technicians, supervisors, and owners can update maintenance tasks" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = maintenanceTaskCompleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid task update" },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const supabase = await createClient();

  const updateFields: Record<string, unknown> = {
    status: v.status,
    completion_notes: v.completion_notes,
    checklist_results: v.checklist_results,
  };

  if (v.status === "completed") {
    updateFields.completed_at = new Date().toISOString();
    updateFields.completed_by = ctx.userId;
    if (v.actual_duration_minutes !== undefined) {
      updateFields.actual_duration_minutes = v.actual_duration_minutes;
    }
  }

  const { data: updated, error } = await supabase
    .from("maintenance_tasks")
    .update(updateFields)
    .eq("id", id)
    .eq("organization_id", ctx.organizationId)
    .select("*")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!updated) {
    return NextResponse.json({ error: "Maintenance task not found" }, { status: 404 });
  }

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_id: ctx.userId,
    action: `maintenance_task.${v.status}`,
    entity_type: "maintenance_task",
    entity_id: id,
    metadata: { status: v.status },
  });

  return NextResponse.json({ task: updated });
}
