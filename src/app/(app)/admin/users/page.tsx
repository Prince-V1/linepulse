import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/context";
import { PageHeader } from "@/components/layout/page-header";
import { AdminUsersClient } from "@/components/admin/admin-users-client";
import type { Department, UserRole } from "@/types/database";

export default async function AdminUsersPage() {
  const ctx = await requireRole(["owner"]);
  const supabase = await createClient();

  const [membersRes, invitesRes, deptsRes] = await Promise.all([
    supabase
      .from("organization_members")
      .select(
        "id, user_id, role, department_id, employee_code, is_active, profiles(full_name, email), departments(name)"
      )
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: true }),
    supabase
      .from("organization_invitations")
      .select("*")
      .eq("organization_id", ctx.organizationId)
      .is("accepted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("departments")
      .select("*")
      .eq("organization_id", ctx.organizationId)
      .order("name"),
  ]);

  const members = (membersRes.data ?? []) as unknown as Array<{
    id: string;
    user_id: string;
    role: UserRole;
    department_id: string | null;
    employee_code: string | null;
    is_active: boolean;
    profiles: { full_name: string; email: string } | null;
    departments: { name: string } | null;
  }>;

  return (
    <div>
      <PageHeader
        title="Team & Role Management"
        description="Onboard employees and enforce role-based operational permissions."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Admin", href: "/admin" },
          { label: "Users" },
        ]}
      />
      <AdminUsersClient
        initialMembers={members}
        initialInvites={(invitesRes.data ?? []) as Array<{
          id: string;
          email: string;
          full_name: string;
          role: UserRole;
          invite_token: string;
          accepted_at: string | null;
          expires_at: string;
        }>}
        departments={(deptsRes.data ?? []) as Department[]}
        currentUserId={ctx.userId}
      />
    </div>
  );
}
