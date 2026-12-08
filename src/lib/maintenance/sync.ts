import type { SupabaseClient } from "@supabase/supabase-js";

const SYNC_TTL_MS = 5 * 60_000; // 5 minutes per organization
const lastSyncByOrg = new Map<string, number>();

/**
 * Throttles preventive maintenance task generation so read-heavy dashboard visits
 * avoid executing write RPCs on every request while staying up to date within 5 minutes.
 */
export async function syncMaintenanceIfStale(
  supabase: SupabaseClient,
  organizationId: string,
  force = false
): Promise<number> {
  const now = Date.now();
  const lastSync = lastSyncByOrg.get(organizationId) ?? 0;

  if (!force && now - lastSync < SYNC_TTL_MS) {
    return 0;
  }

  // Bound cache size cleanly
  if (lastSyncByOrg.size > 1000) {
    lastSyncByOrg.clear();
  }
  lastSyncByOrg.set(organizationId, now);

  const { data } = await supabase.rpc("sync_maintenance_tasks", {
    p_org_id: organizationId,
  });
  return typeof data === "number" ? data : 0;
}
