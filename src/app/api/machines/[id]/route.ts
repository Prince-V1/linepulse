import { z } from "zod";
import {
  apiError,
  apiOk,
  parseJsonBody,
  recordAuditLog,
  requireApiAuth,
  validateUuid,
} from "@/lib/api/handler";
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
  const idCheck = validateUuid(id, "machine ID");
  if (!idCheck.ok) return idCheck.response;

  const auth = await requireApiAuth(request, {
    roles: ["owner", "supervisor"],
    rateLimitBucket: "machines:update",
    maxRequests: 40,
  });
  if (!auth.ok) return auth.response;

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return apiError("Invalid JSON request body", 400);
  }

  // Handle operator/technician assignment updates
  if ("assignments" in body && Array.isArray(body.assignments)) {
    const parsedAssign = assignSchema.safeParse(body);
    if (!parsedAssign.success) {
      return apiError("Invalid operator assignments payload", 400);
    }

    const { data: existingMachine } = await auth.supabase
      .from("machines")
      .select("id")
      .eq("id", idCheck.id)
      .eq("organization_id", auth.ctx.organizationId)
      .maybeSingle();

    if (!existingMachine) {
      return apiError("Machine not found", 404);
    }

    await auth.supabase
      .from("machine_assignments")
      .delete()
      .eq("machine_id", idCheck.id)
      .eq("organization_id", auth.ctx.organizationId);

    if (parsedAssign.data.assignments.length > 0) {
      const rows = parsedAssign.data.assignments.map((a) => ({
        organization_id: auth.ctx.organizationId,
        machine_id: idCheck.id,
        user_id: a.user_id,
        assignment_type: a.assignment_type,
        assigned_by: auth.ctx.userId,
      }));
      const { error: insErr } = await auth.supabase
        .from("machine_assignments")
        .insert(rows);
      if (insErr) return apiError(insErr.message, 400);
    }

    await recordAuditLog(auth.supabase, {
      organizationId: auth.ctx.organizationId,
      actorId: auth.ctx.userId,
      action: "machine.assignments_updated",
      entityType: "machine",
      entityId: idCheck.id,
      metadata: { count: parsedAssign.data.assignments.length },
    });

    return apiOk({ ok: true });
  }

  const parsed = machineUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message ?? "Invalid machine update",
      400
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

  const { data: updated, error } = await auth.supabase
    .from("machines")
    .update(updatePayload)
    .eq("id", idCheck.id)
    .eq("organization_id", auth.ctx.organizationId)
    .select("*, departments(id, name, code)")
    .maybeSingle();

  if (error) return apiError(error.message, 400);
  if (!updated) return apiError("Machine not found", 404);

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action:
      v.operational_status === "archived" ? "machine.archived" : "machine.updated",
    entityType: "machine",
    entityId: idCheck.id,
    metadata: updatePayload,
  });

  return apiOk({ machine: updated });
}
