import {
  apiError,
  apiOk,
  parseJsonBody,
  recordAuditLog,
  requireApiAuth,
} from "@/lib/api/handler";
import { machineCreateSchema } from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("machines")
    .select("*, departments(id, name, code)")
    .eq("organization_id", auth.ctx.organizationId)
    .order("created_at", { ascending: false });

  if (error) return apiError(error.message, 400);
  return apiOk({ machines: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request, {
    roles: ["owner", "supervisor"],
    rateLimitBucket: "machines:create",
    maxRequests: 30,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, machineCreateSchema);
  if (!parsed.ok) return parsed.response;

  const v = parsed.data;
  const { data: created, error } = await auth.supabase
    .from("machines")
    .insert({
      organization_id: auth.ctx.organizationId,
      name: v.name,
      machine_code: v.machine_code.toUpperCase(),
      category: v.category,
      manufacturer: v.manufacturer,
      model_number: v.model_number,
      serial_number: v.serial_number,
      installation_date: v.installation_date || null,
      factory_location: v.factory_location,
      department_id: v.department_id || null,
      operational_status: v.operational_status,
      maintenance_interval_days: v.maintenance_interval_days,
      operating_hours_per_day: v.operating_hours_per_day,
      description: v.description,
      created_by: auth.ctx.userId,
    })
    .select("*, departments(id, name, code)")
    .single();

  if (error) {
    if (error.code === "23505") {
      return apiError(
        "A machine with this machine code already exists in your factory.",
        409
      );
    }
    return apiError(error.message, 400);
  }

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action: "machine.created",
    entityType: "machine",
    entityId: created.id,
    metadata: { machine_code: created.machine_code, name: created.name },
  });

  return apiOk({ machine: created }, 201);
}
