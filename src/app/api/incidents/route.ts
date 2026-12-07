import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAuthContext } from "@/lib/auth/context";
import { incidentCreateSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("incidents")
    .select("*, machines(id, name, machine_code, factory_location)")
    .eq("organization_id", ctx.organizationId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ incidents: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`incidents:create:${ctx.userId}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many breakdown reports submitted. Please wait briefly." },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = incidentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid breakdown payload" },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const supabase = await createClient();

  // Verify machine belongs to the user's organization and isn't archived
  const { data: machine } = await supabase
    .from("machines")
    .select("id, machine_code, name, operational_status")
    .eq("id", v.machine_id)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  if (!machine) {
    return NextResponse.json(
      { error: "Machine not found in your factory workspace." },
      { status: 404 }
    );
  }

  if (machine.operational_status === "archived") {
    return NextResponse.json(
      { error: "Cannot report breakdown on an archived machine." },
      { status: 400 }
    );
  }

  // Prevent duplicate submission within 2 minutes for identical machine + title
  const twoMinutesAgo = new Date(Date.now() - 120_000).toISOString();
  const { data: duplicate } = await supabase
    .from("incidents")
    .select("id, incident_code")
    .eq("organization_id", ctx.organizationId)
    .eq("machine_id", v.machine_id)
    .eq("title", v.title)
    .gte("created_at", twoMinutesAgo)
    .not("status", "in", "(resolved,closed)")
    .maybeSingle();

  if (duplicate) {
    return NextResponse.json(
      {
        error: `Duplicate report prevented: ${duplicate.incident_code} was just submitted for this machine.`,
        existingId: duplicate.id,
      },
      { status: 409 }
    );
  }

  const { data: created, error } = await supabase
    .from("incidents")
    .insert({
      organization_id: ctx.organizationId,
      machine_id: v.machine_id,
      reported_by: ctx.userId,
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
      return NextResponse.json(
        { error: "Duplicate submission detected." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("incident_activity").insert({
    organization_id: ctx.organizationId,
    incident_id: created.id,
    actor_id: ctx.userId,
    action_type: "reported",
    to_status: "reported",
    note: `Breakdown reported (${v.priority} · ${v.problem_category}): ${v.title}`,
    is_internal: false,
    photo_path: v.fault_photo_path || null,
  });

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_id: ctx.userId,
    action: "incident.reported",
    entity_type: "incident",
    entity_id: created.id,
    metadata: {
      incident_code: created.incident_code,
      machine_code: machine.machine_code,
      priority: v.priority,
    },
  });

  return NextResponse.json({ incident: created }, { status: 201 });
}
