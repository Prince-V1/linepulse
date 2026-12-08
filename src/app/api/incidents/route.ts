import {
  apiError,
  apiOk,
  parseJsonBody,
  recordAuditLog,
  requireApiAuth,
} from "@/lib/api/handler";
import { incidentCreateSchema } from "@/lib/validation/schemas";

export async function GET(request: Request) {
  const auth = await requireApiAuth(request);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("incidents")
    .select("*, machines(id, name, machine_code, factory_location)")
    .eq("organization_id", auth.ctx.organizationId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return apiError(error.message, 400);
  return apiOk({ incidents: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(request, {
    rateLimitBucket: "incidents:create",
    maxRequests: 20,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, incidentCreateSchema);
  if (!parsed.ok) return parsed.response;

  const v = parsed.data;
  const { data: machine } = await auth.supabase
    .from("machines")
    .select("id, machine_code, name, operational_status")
    .eq("id", v.machine_id)
    .eq("organization_id", auth.ctx.organizationId)
    .maybeSingle();

  if (!machine) {
    return apiError("Machine not found in your factory workspace.", 404);
  }
  if (machine.operational_status === "archived") {
    return apiError("Cannot report breakdown on an archived machine.", 400);
  }

  const twoMinutesAgo = new Date(Date.now() - 120_000).toISOString();
  const { data: duplicate } = await auth.supabase
    .from("incidents")
    .select("id, incident_code")
    .eq("organization_id", auth.ctx.organizationId)
    .eq("machine_id", v.machine_id)
    .eq("title", v.title)
    .gte("created_at", twoMinutesAgo)
    .not("status", "in", "(resolved,closed)")
    .maybeSingle();

  if (duplicate) {
    return apiError(
      `Duplicate report prevented: ${duplicate.incident_code} was just submitted for this machine.`,
      409
    );
  }

  const { data: created, error } = await auth.supabase
    .from("incidents")
    .insert({
      organization_id: auth.ctx.organizationId,
      machine_id: v.machine_id,
      reported_by: auth.ctx.userId,
      problem_category: v.problem_category,
      priority: v.priority,
      status: "reported",
      title: v.title,
      fault_description: v.fault_description,
      fault_photo_path: v.fault_photo_path || null,
      downtime_started_at: v.downtime_started_at || new Date().toISOString(),
      idempotency_key: v.idempotency_key || null,
    })
    .select("*, machines(id, name, machine_code, factory_location)")
    .single();

  if (error) {
    if (error.code === "23505") {
      return apiError("Duplicate submission detected.", 409);
    }
    return apiError(error.message, 400);
  }

  await auth.supabase.from("incident_activity").insert({
    organization_id: auth.ctx.organizationId,
    incident_id: created.id,
    actor_id: auth.ctx.userId,
    action_type: "reported",
    to_status: "reported",
    note: `Breakdown reported (${v.priority} · ${v.problem_category}): ${v.title}`,
    is_internal: false,
    photo_path: v.fault_photo_path || null,
  });

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action: "incident.reported",
    entityType: "incident",
    entityId: created.id,
    metadata: {
      incident_code: created.incident_code,
      machine_code: machine.machine_code,
      priority: v.priority,
    },
  });

  return apiOk({ incident: created }, 201);
}
