import { cache } from "react";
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

/**
 * Memoized per-request via React.cache() so layout and page Server Components
 * share a single Supabase auth and organization lookup pass.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  const supabase = await createClient();
  let {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if ((authError || !user) && process.env.LINEPULSE_WORKSPACE_EMAIL && process.env.LINEPULSE_WORKSPACE_PASSWORD) {
    const signInRes = await supabase.auth.signInWithPassword({
      email: process.env.LINEPULSE_WORKSPACE_EMAIL,
      password: process.env.LINEPULSE_WORKSPACE_PASSWORD,
    });
    user = signInRes.data.user ?? null;
    authError = signInRes.error;
  }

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

  if (!membership?.organization_id) {
    return {
      userId: user.id,
      email: user.email ?? "",
      profile: (profile as Profile | null) ?? null,
      membership: null,
      organization: null,
      settings: null,
      role: null,
      organizationId: null,
    };
  }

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

  return {
    userId: user.id,
    email: user.email ?? "",
    profile: (profile as Profile | null) ?? null,
    membership: membership as OrganizationMember,
    organization: (orgRes.data as Organization | null) ?? null,
    settings: (settingsRes.data as OrganizationSettings | null) ?? null,
    role: (membership.role as UserRole | undefined) ?? null,
    organizationId: membership.organization_id,
  };
});

export async function requireAuthContext(): Promise<
  AuthContext & { organizationId: string; role: UserRole; organization: Organization }
> {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role || !ctx.organization) {
    throw new Error(
      "Active LinePulse workspace session unavailable. Verify LINEPULSE_WORKSPACE_EMAIL and LINEPULSE_WORKSPACE_PASSWORD in environment configuration."
    );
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
