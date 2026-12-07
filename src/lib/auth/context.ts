import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type {
  Organization,
  OrganizationMember,
  OrganizationSettings,
  Profile,
  UserRole,
} from "@/types/database";

export interface AuthContext {
  userId: string;
  email: string;
  profile: Profile | null;
  membership: OrganizationMember | null;
  organization: Organization | null;
  settings: OrganizationSettings | null;
  role: UserRole | null;
  organizationId: string | null;
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const [{ data: profile }, { data: membership }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("organization_members")
      .select("*, departments(*)")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  let organization: Organization | null = null;
  let settings: OrganizationSettings | null = null;

  if (membership?.organization_id) {
    const [orgRes, settingsRes] = await Promise.all([
      supabase
        .from("organizations")
        .select("*")
        .eq("id", membership.organization_id)
        .maybeSingle(),
      supabase
        .from("organization_settings")
        .select("*")
        .eq("organization_id", membership.organization_id)
        .maybeSingle(),
    ]);
    organization = (orgRes.data as Organization | null) ?? null;
    settings = (settingsRes.data as OrganizationSettings | null) ?? null;
  }

  return {
    userId: user.id,
    email: user.email ?? "",
    profile: (profile as Profile | null) ?? null,
    membership: (membership as OrganizationMember | null) ?? null,
    organization,
    settings,
    role: (membership?.role as UserRole | undefined) ?? null,
    organizationId: membership?.organization_id ?? null,
  };
}

export async function requireAuthContext(): Promise<
  AuthContext & { organizationId: string; role: UserRole; organization: Organization }
> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/login");
  }
  if (!ctx.organizationId || !ctx.role || !ctx.organization) {
    redirect("/onboarding");
  }
  return ctx as AuthContext & {
    organizationId: string;
    role: UserRole;
    organization: Organization;
  };
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<AuthContext & { organizationId: string; role: UserRole; organization: Organization }> {
  const ctx = await requireAuthContext();
  if (!allowedRoles.includes(ctx.role)) {
    redirect("/dashboard?error=forbidden");
  }
  return ctx;
}

export function canManageMachines(role: UserRole | null): boolean {
  return role === "owner" || role === "supervisor";
}

export function canManageIncidents(role: UserRole | null): boolean {
  return role === "owner" || role === "supervisor";
}

export function canExecuteRepairs(role: UserRole | null): boolean {
  return role === "owner" || role === "supervisor" || role === "technician";
}

export function isOwner(role: UserRole | null): boolean {
  return role === "owner";
}
