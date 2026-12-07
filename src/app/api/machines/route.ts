import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canManageMachines, getAuthContext } from "@/lib/auth/context";
import { machineCreateSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/rate-limit";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("machines")
    .select("*, departments(id, name, code)")
    .eq("organization_id", ctx.organizationId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ machines: data ?? [] });
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageMachines(ctx.role)) {
    return NextResponse.json(
      { error: "Only owners and supervisors can register machines" },
      { status: 403 }
    );
  }

  const rl = checkRateLimit(`machines:create:${ctx.userId}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Try again shortly." },
      { status: 429 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = machineCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid machine data" },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const supabase = await createClient();

  const { data: created, error } = await supabase
    .from("machines")
    .insert({
      organization_id: ctx.organizationId,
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
      created_by: ctx.userId,
    })
    .select("*, departments(id, name, code)")
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "A machine with this machine code already exists in your factory." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_id: ctx.userId,
    action: "machine.created",
    entity_type: "machine",
    entity_id: created.id,
    metadata: {
      machine_code: created.machine_code,
      name: created.name,
    },
  });

  return NextResponse.json({ machine: created }, { status: 201 });
}
