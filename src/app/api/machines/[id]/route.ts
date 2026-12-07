import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { canManageMachines, getAuthContext } from "@/lib/auth/context";
import { machineUpdateSchema } from "@/lib/validation/schemas";

const assignSchema = z.object({
  assignments: z.array(
    z.object({
      user_id: z.string().uuid(),
      assignment_type: z.enum([
        "primary_operator",
        "backup_operator",
        "lead_technician",
      ]),
    })
  ),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageMachines(ctx.role)) {
    return NextResponse.json(
      { error: "Only owners and supervisors can update machines" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const supabase = await createClient();

  // Check if this is an operator/technician assignment update
  if (body && Array.isArray(body.assignments)) {
    const parsedAssign = assignSchema.safeParse(body);
    if (!parsedAssign.success) {
      return NextResponse.json(
        { error: "Invalid operator assignments payload" },
        { status: 400 }
      );
    }

    const { data: existingMachine } = await supabase
      .from("machines")
      .select("id")
      .eq("id", id)
      .eq("organization_id", ctx.organizationId)
      .maybeSingle();

    if (!existingMachine) {
      return NextResponse.json({ error: "Machine not found" }, { status: 404 });
    }

    await supabase
      .from("machine_assignments")
      .delete()
      .eq("machine_id", id)
      .eq("organization_id", ctx.organizationId);

    if (parsedAssign.data.assignments.length > 0) {
      const rows = parsedAssign.data.assignments.map((a) => ({
        organization_id: ctx.organizationId!,
        machine_id: id,
        user_id: a.user_id,
        assignment_type: a.assignment_type,
        assigned_by: ctx.userId,
      }));
      const { error: insErr } = await supabase
        .from("machine_assignments")
        .insert(rows);
      if (insErr) {
        return NextResponse.json({ error: insErr.message }, { status: 400 });
      }
    }

    await supabase.from("audit_logs").insert({
      organization_id: ctx.organizationId,
      actor_id: ctx.userId,
      action: "machine.assignments_updated",
      entity_type: "machine",
      entity_id: id,
      metadata: { count: parsedAssign.data.assignments.length },
    });

    return NextResponse.json({ ok: true });
  }

  const parsed = machineUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid machine update" },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const updatePayload: Record<string, unknown> = {};
  if (v.name !== undefined) updatePayload.name = v.name;
  if (v.machine_code !== undefined)
    updatePayload.machine_code = v.machine_code.toUpperCase();
  if (v.category !== undefined) updatePayload.category = v.category;
  if (v.manufacturer !== undefined) updatePayload.manufacturer = v.manufacturer;
  if (v.model_number !== undefined) updatePayload.model_number = v.model_number;
  if (v.serial_number !== undefined) updatePayload.serial_number = v.serial_number;
  if (v.installation_date !== undefined)
    updatePayload.installation_date = v.installation_date || null;
  if (v.factory_location !== undefined)
    updatePayload.factory_location = v.factory_location;
  if (v.department_id !== undefined)
    updatePayload.department_id = v.department_id || null;
  if (v.operational_status !== undefined) {
    updatePayload.operational_status = v.operational_status;
    updatePayload.archived_at =
      v.operational_status === "archived" ? new Date().toISOString() : null;
  }
  if (v.maintenance_interval_days !== undefined)
    updatePayload.maintenance_interval_days = v.maintenance_interval_days;
  if (v.operating_hours_per_day !== undefined)
    updatePayload.operating_hours_per_day = v.operating_hours_per_day;
  if (v.description !== undefined) updatePayload.description = v.description;

  const { data: updated, error } = await supabase
    .from("machines")
    .update(updatePayload)
    .eq("id", id)
    .eq("organization_id", ctx.organizationId)
    .select("*, departments(id, name, code)")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!updated) {
    return NextResponse.json({ error: "Machine not found" }, { status: 404 });
  }

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_id: ctx.userId,
    action:
      v.operational_status === "archived"
        ? "machine.archived"
        : "machine.updated",
    entity_type: "machine",
    entity_id: id,
    metadata: updatePayload,
  });

  return NextResponse.json({ machine: updated });
}
