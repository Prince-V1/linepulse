import { apiError, apiOk, requireApiAuth } from "@/lib/api/handler";

function escapeLike(input: string): string {
  return input.replace(/[%_\\,()]/g, "");
}

export async function GET(request: Request) {
  const auth = await requireApiAuth(request, {
    rateLimitBucket: "global:search",
    maxRequests: 90,
  });
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const rawQ = (searchParams.get("q") || "").trim();
  if (rawQ.length < 1) {
    return apiOk({ machines: [], incidents: [], workOrders: [] });
  }

  const clean = escapeLike(rawQ.slice(0, 64));
  if (!clean) {
    return apiOk({ machines: [], incidents: [], workOrders: [] });
  }
  const pattern = `%${clean}%`;

  const [machinesRes, incidentsRes, workOrdersRes] = await Promise.all([
    auth.supabase
      .from("machines")
      .select("id, name, machine_code, operational_status, factory_location")
      .eq("organization_id", auth.ctx.organizationId)
      .or(
        `name.ilike.${pattern},machine_code.ilike.${pattern},factory_location.ilike.${pattern}`
      )
      .order("machine_code")
      .limit(5),
    auth.supabase
      .from("incidents")
      .select("id, incident_code, title, status, priority")
      .eq("organization_id", auth.ctx.organizationId)
      .or(`incident_code.ilike.${pattern},title.ilike.${pattern}`)
      .order("created_at", { ascending: false })
      .limit(5),
    auth.supabase
      .from("work_orders")
      .select("id, work_order_number, title, status, priority")
      .eq("organization_id", auth.ctx.organizationId)
      .or(`work_order_number.ilike.${pattern},title.ilike.${pattern}`)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  if (machinesRes.error || incidentsRes.error || workOrdersRes.error) {
    return apiError("Search query failed", 400);
  }

  return apiOk({
    machines: machinesRes.data ?? [],
    incidents: incidentsRes.data ?? [],
    workOrders: workOrdersRes.data ?? [],
  });
}
