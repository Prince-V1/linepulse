import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canExecuteRepairs, getAuthContext } from "@/lib/auth/context";
import { workOrderPartSchema } from "@/lib/validation/schemas";

export async function POST(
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
      { error: "Only technicians, supervisors, and owners can log spare parts" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = workOrderPartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid spare part payload" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: wo } = await supabase
    .from("work_orders")
    .select("id")
    .eq("id", id)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  if (!wo) {
    return NextResponse.json({ error: "Work order not found" }, { status: 404 });
  }

  const v = parsed.data;
  const { data: part, error } = await supabase
    .from("work_order_parts")
    .insert({
      organization_id: ctx.organizationId,
      work_order_id: id,
      part_name: v.part_name,
      part_number: v.part_number,
      quantity: v.quantity,
      unit_cost: v.unit_cost,
      notes: v.notes,
      added_by: ctx.userId,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ part }, { status: 201 });
}
