import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext, isOwner } from "@/lib/auth/context";
import { inviteEmployeeSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/rate-limit";

const updateMemberSchema = z.object({
  member_id: z.string().uuid(),
  role: z.enum(["owner", "supervisor", "operator", "technician"]).optional(),
  is_active: z.boolean().optional(),
  department_id: z.string().uuid().nullable().optional(),
});

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isOwner(ctx.role)) {
    return NextResponse.json(
      { error: "Only factory owners can add or invite employees" },
      { status: 403 }
    );
  }

  const rl = checkRateLimit(`admin:invite:${ctx.userId}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = inviteEmployeeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid employee payload" },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const supabase = await createClient();
  const adminClient = createAdminClient();

  // If SUPABASE_SERVICE_ROLE_KEY is configured and a password was supplied, create user directly
  if (adminClient && v.password && v.password.length >= 8) {
    const { data: userRes, error: authErr } =
      await adminClient.auth.admin.createUser({
        email: v.email,
        password: v.password,
        email_confirm: true,
        user_metadata: { full_name: v.full_name },
      });

    if (authErr || !userRes.user) {
      return NextResponse.json(
        { error: authErr?.message || "Failed to provision user" },
        { status: 400 }
      );
    }

    const { error: memErr } = await supabase
      .from("organization_members")
      .insert({
        organization_id: ctx.organizationId,
        user_id: userRes.user.id,
        role: v.role,
        department_id: v.department_id || null,
        employee_code: v.employee_code || null,
      });

    if (memErr) {
      return NextResponse.json({ error: memErr.message }, { status: 400 });
    }

    await supabase.from("audit_logs").insert({
      organization_id: ctx.organizationId,
      actor_id: ctx.userId,
      action: "member.created",
      entity_type: "organization_member",
      entity_id: userRes.user.id,
      metadata: { email: v.email, role: v.role },
    });

    return NextResponse.json({ mode: "created", email: v.email }, { status: 201 });
  }

  // Standard invitation link flow (works without exposing service role key)
  const { data: invite, error } = await supabase
    .from("organization_invitations")
    .insert({
      organization_id: ctx.organizationId,
      email: v.email.toLowerCase(),
      full_name: v.full_name,
      role: v.role,
      department_id: v.department_id || null,
      employee_code: v.employee_code || null,
      invited_by: ctx.userId,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_id: ctx.userId,
    action: "member.invited",
    entity_type: "organization_invitation",
    entity_id: invite.id,
    metadata: { email: v.email, role: v.role },
  });

  return NextResponse.json({ mode: "invited", invitation: invite }, { status: 201 });
}

export async function PATCH(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isOwner(ctx.role)) {
    return NextResponse.json(
      { error: "Only factory owners can modify team permissions" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = updateMemberSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid member update" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: target } = await supabase
    .from("organization_members")
    .select("*")
    .eq("id", parsed.data.member_id)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "Member not found" }, { status: 404 });
  }

  if (
    target.user_id === ctx.userId &&
    ((parsed.data.role && parsed.data.role !== "owner") ||
      parsed.data.is_active === false)
  ) {
    return NextResponse.json(
      { error: "You cannot demote or deactivate your own owner account." },
      { status: 400 }
    );
  }

  const updateFields: Record<string, unknown> = {};
  if (parsed.data.role !== undefined) updateFields.role = parsed.data.role;
  if (parsed.data.is_active !== undefined)
    updateFields.is_active = parsed.data.is_active;
  if (parsed.data.department_id !== undefined)
    updateFields.department_id = parsed.data.department_id;

  const { data: updated, error } = await supabase
    .from("organization_members")
    .update(updateFields)
    .eq("id", parsed.data.member_id)
    .eq("organization_id", ctx.organizationId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_id: ctx.userId,
    action: "member.permissions_updated",
    entity_type: "organization_member",
    entity_id: updated.id,
    metadata: updateFields,
  });

  return NextResponse.json({ member: updated });
}
