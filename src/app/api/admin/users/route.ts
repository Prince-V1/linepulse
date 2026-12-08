import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  apiError,
  apiOk,
  parseJsonBody,
  recordAuditLog,
  requireApiAuth,
} from "@/lib/api/handler";
import { inviteEmployeeSchema } from "@/lib/validation/schemas";

const updateMemberSchema = z.object({
  member_id: z.string().uuid(),
  role: z.enum(["owner", "supervisor", "operator", "technician"]).optional(),
  is_active: z.boolean().optional(),
  department_id: z.string().uuid().nullable().optional(),
});

export async function POST(request: Request) {
  const auth = await requireApiAuth(request, {
    roles: ["owner"],
    rateLimitBucket: "admin:invite",
    maxRequests: 20,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, inviteEmployeeSchema);
  if (!parsed.ok) return parsed.response;

  const v = parsed.data;
  const adminClient = createAdminClient();

  if (adminClient && v.password && v.password.length >= 8) {
    const { data: userRes, error: authErr } =
      await adminClient.auth.admin.createUser({
        email: v.email,
        password: v.password,
        email_confirm: true,
        user_metadata: { full_name: v.full_name },
      });

    if (authErr || !userRes.user) {
      return apiError(authErr?.message || "Failed to provision user", 400);
    }

    const { error: memErr } = await auth.supabase
      .from("organization_members")
      .insert({
        organization_id: auth.ctx.organizationId,
        user_id: userRes.user.id,
        role: v.role,
        department_id: v.department_id || null,
        employee_code: v.employee_code || null,
      });

    if (memErr) return apiError(memErr.message, 400);

    await recordAuditLog(auth.supabase, {
      organizationId: auth.ctx.organizationId,
      actorId: auth.ctx.userId,
      action: "member.created",
      entityType: "organization_member",
      entityId: userRes.user.id,
      metadata: { email: v.email, role: v.role },
    });

    return apiOk({ mode: "created", email: v.email }, 201);
  }

  const { data: invite, error } = await auth.supabase
    .from("organization_invitations")
    .insert({
      organization_id: auth.ctx.organizationId,
      email: v.email.toLowerCase(),
      full_name: v.full_name,
      role: v.role,
      department_id: v.department_id || null,
      employee_code: v.employee_code || null,
      invited_by: auth.ctx.userId,
    })
    .select("*")
    .single();

  if (error) return apiError(error.message, 400);

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action: "member.invited",
    entityType: "organization_invitation",
    entityId: invite.id,
    metadata: { email: v.email, role: v.role },
  });

  return apiOk({ mode: "invited", invitation: invite }, 201);
}

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(request, {
    roles: ["owner"],
    rateLimitBucket: "admin:member-update",
    maxRequests: 30,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, updateMemberSchema);
  if (!parsed.ok) return parsed.response;

  const { data: target } = await auth.supabase
    .from("organization_members")
    .select("*")
    .eq("id", parsed.data.member_id)
    .eq("organization_id", auth.ctx.organizationId)
    .maybeSingle();

  if (!target) return apiError("Member not found", 404);

  if (
    target.user_id === auth.ctx.userId &&
    ((parsed.data.role && parsed.data.role !== "owner") ||
      parsed.data.is_active === false)
  ) {
    return apiError(
      "You cannot demote or deactivate your own owner account.",
      400
    );
  }

  const updateFields: Record<string, unknown> = {};
  if (parsed.data.role !== undefined) updateFields.role = parsed.data.role;
  if (parsed.data.is_active !== undefined)
    updateFields.is_active = parsed.data.is_active;
  if (parsed.data.department_id !== undefined)
    updateFields.department_id = parsed.data.department_id;

  const { data: updated, error } = await auth.supabase
    .from("organization_members")
    .update(updateFields)
    .eq("id", parsed.data.member_id)
    .eq("organization_id", auth.ctx.organizationId)
    .select("*")
    .single();

  if (error) return apiError(error.message, 400);

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action: "member.permissions_updated",
    entityType: "organization_member",
    entityId: updated.id,
    metadata: updateFields,
  });

  return apiOk({ member: updated });
}
