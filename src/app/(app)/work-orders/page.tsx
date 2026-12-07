import { createClient } from "@/lib/supabase/server";
import { fetchOrgMembers } from "@/lib/supabase/queries";
import { requireAuthContext } from "@/lib/auth/context";
import { PageHeader } from "@/components/layout/page-header";
import { WorkOrdersClient } from "@/components/work-orders/work-orders-client";
import type { Machine, WorkOrder, WorkOrderPart } from "@/types/database";

export default async function WorkOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await requireAuthContext();
  const params = await searchParams;
  const supabase = await createClient();

  const [woRes, partsRes, machinesRes, technicians] = await Promise.all([
    supabase
      .from("work_orders")
      .select("*, machines(id, name, machine_code, factory_location)")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("work_order_parts")
      .select("*")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("machines")
      .select("*")
      .eq("organization_id", ctx.organizationId)
      .order("name"),
    fetchOrgMembers(supabase, ctx.organizationId, ["technician", "supervisor", "owner"]),
  ]);

  return (
    <div>
      <PageHeader
        title="Work Orders"
        description="Assign repair jobs, track actual repair duration, and log spare parts consumed."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Work Orders" },
        ]}
      />
      <WorkOrdersClient
        initialWorkOrders={(woRes.data ?? []) as WorkOrder[]}
        initialParts={(partsRes.data ?? []) as WorkOrderPart[]}
        machines={(machinesRes.data ?? []) as Machine[]}
        technicians={technicians}
        role={ctx.role}
        currentUserId={ctx.userId}
        currency={ctx.settings?.currency_code || "USD"}
        initialSearch={params.q || ""}
      />
    </div>
  );
}
