import type { SupabaseClient } from "@supabase/supabase-js";

export interface MemberProfileOption {
  user_id: string;
  role: string;
  full_name: string;
  email: string;
}

export function extractProfile(
  raw: unknown
): { id: string; full_name: string; email: string } | null {
  if (!raw) return null;
  const obj = Array.isArray(raw) ? raw[0] : raw;
  if (!obj || typeof obj !== "object") return null;
  const rec = obj as Record<string, unknown>;
  return {
    id: String(rec.id ?? ""),
    full_name: String(rec.full_name ?? ""),
    email: String(rec.email ?? ""),
  };
}

export async function fetchOrgMembers(
  supabase: SupabaseClient,
  organizationId: string,
  roles?: string[]
): Promise<MemberProfileOption[]> {
  let query = supabase
    .from("organization_members")
    .select("user_id, role, profiles(id, full_name, email)")
    .eq("organization_id", organizationId)
    .eq("is_active", true);

  if (roles && roles.length > 0) {
    query = query.in("role", roles);
  }

  const { data } = await query;
  return (data ?? []).map((row) => {
    const profile = extractProfile(row.profiles);
    return {
      user_id: String(row.user_id),
      role: String(row.role),
      full_name: profile?.full_name || "",
      email: profile?.email || "",
    };
  });
}
