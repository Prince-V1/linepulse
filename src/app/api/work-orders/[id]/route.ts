import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canManageIncidents, getAuthContext } from "@/lib/auth/context";
import { workOrderUpdateSchema } from "@/lib/validation/schemas";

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
  const parsed = workOrderUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid work order update" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: current } = await supabase
    .from("work_orders")
    .select("*")
    .eq("id", id)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  if (!current) {
    return NextResponse.json({ error: "Work order not found" }, { status: 404 });
  }

  const isManager = canManageIncidents(ctx.role);
  const isAssignedTech =
    ctx.role === "technician" && current.assigned_to === ctx.userId;

  if (!isManager && !isAssignedTech) {
    return NextResponse.json(
      { error: "Not authorized to update this work order" },
      { status: 403 }
    );
  }

  const v = parsed.data;
  if (!isManager && (v.assigned_to !== undefined || v.priority !== undefined)) {
    return NextResponse.json(
      { error: "Only owners and supervisors can reassign or reprioritize work orders" },
      { status: 403 }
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
      const completedIso = new Date().toISOString();
      updateFields.completed_at = completedIso;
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

  const { data: updated, error } = await supabase
    .from("work_orders")
    .update(updateFields)
    .eq("id", id)
    .eq("organization_id", ctx.organizationId)
    .select("*, machines(id, name, machine_code, factory_location)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Sync linked incident status when work order starts or completes
  if (updated.incident_id && v.status === "in_progress") {
    await supabase
      .from("incidents")
      .update({ status: "in_progress" })
      .eq("id", updated.incident_id)
      .eq("organization_id", ctx.organizationId)
      .in("status", ["reported", "acknowledged", "assigned"]);
  }

  if (v.status === "completed") {
    if (updated.incident_id) {
      await supabase
        .from("incidents")
        .update({
          status: "resolved",
          resolution_notes:
            updated.repair_notes || "Resolved via work order completion.",
        })
        .eq("id", updated.incident_id)
        .eq("organization_id", ctx.organizationId);
    }

    // Notify supervisors/owners of completion
    const { data: managers } = await supabase
      .from("organization_members")
      .select("user_id")
      .eq("organization_id", ctx.organizationId)
      .eq("is_active", true)
      .in("role", ["owner", "supervisor"]);

    if (managers && managers.length > 0) {
      const rows = managers
        .filter((m) => m.user_id !== ctx.userId)
        .map((m) => ({
          organization_id: ctx.organizationId,
          user_id: m.user_id,
          type: "work_order_completed",
          title: `Completed ${updated.work_order_number}`,
          message: `${updated.machines?.machine_code || "Machine"} — ${updated.title}`,
          entity_type: "work_order",
          entity_id: updated.id,
          action_url: "/work-orders",
        }));
      if (rows.length > 0) {
        await supabase.from("notifications").insert(rows);
      }
    }
  }

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_id: ctx.userId,
    action: "work_order.updated",
    entity_type: "work_order",
    entity_id: id,
    metadata: updateFields,
  });

  return NextResponse.json({ workOrder: updated });
}
