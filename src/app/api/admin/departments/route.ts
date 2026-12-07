import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getAuthContext, isOwner } from "@/lib/auth/context";

const deptSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[A-Za-z0-9\-_]+$/),
  description: z.string().trim().max(300).optional().default(""),
});

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isOwner(ctx.role)) {
    return NextResponse.json({ error: "Owner permission required" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = deptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid department" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: created, error } = await supabase
    .from("departments")
    .insert({
      organization_id: ctx.organizationId,
      name: parsed.data.name,
      code: parsed.data.code.toUpperCase(),
      description: parsed.data.description,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_id: ctx.userId,
    action: "department.created",
    entity_type: "department",
    entity_id: created.id,
    metadata: { name: created.name, code: created.code },
  });

  return NextResponse.json({ department: created }, { status: 201 });
}
