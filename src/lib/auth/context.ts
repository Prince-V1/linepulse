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
 * Memoized per-request via React.cache().
 * Uses local JWT claims validation (getClaims) first for sub-millisecond verification,
 * falling back to workspace sign-in only when no active session cookie is present.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  const supabase = await createClient();

  let userId: string | null = null;
  let email = "";

  const { data: claimsData } = await supabase.auth.getClaims();
  const sub = claimsData?.claims?.sub;
  if (typeof sub === "string" && sub.length > 0) {
    userId = sub;
    email =
      typeof claimsData?.claims?.email === "string"
        ? claimsData.claims.email
        : "";
  } else if (
    process.env.LINEPULSE_WORKSPACE_EMAIL &&
    process.env.LINEPULSE_WORKSPACE_PASSWORD
  ) {
    const signInRes = await supabase.auth.signInWithPassword({
      email: process.env.LINEPULSE_WORKSPACE_EMAIL,
      password: process.env.LINEPULSE_WORKSPACE_PASSWORD,
    });
    userId = signInRes.data.user?.id ?? null;
    email = signInRes.data.user?.email ?? "";
  }

  if (!userId) {
    return null;
  }

  // Fetch profile and membership + organization in a single parallel round-trip
  const [{ data: profile }, { data: membership }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("organization_members")
      .select("*, departments(*), organizations(*)")
      .eq("user_id", userId)
      .eq("is_active", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!membership?.organization_id) {
    return {
      userId,
      email: email || (profile?.email ?? ""),
      profile: (profile as Profile | null) ?? null,
      membership: null,
      organization: null,
      settings: null,
      role: null,
      organizationId: null,
    };
  }

  const rawOrg = (membership as Record<string, unknown>).organizations;
  const organization = (
    Array.isArray(rawOrg) ? rawOrg[0] : rawOrg
  ) as Organization | null;

  const { data: settings } = await supabase
    .from("organization_settings")
    .select("*")
    .eq("organization_id", membership.organization_id)
    .maybeSingle();

  return {
    userId,
    email: email || (profile?.email ?? ""),
    profile: (profile as Profile | null) ?? null,
    membership: membership as OrganizationMember,
    organization: organization ?? null,
    settings: (settings as OrganizationSettings | null) ?? null,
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
