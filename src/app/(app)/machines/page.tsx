import { createClient } from "@/lib/supabase/server";
import { canManageMachines, requireAuthContext } from "@/lib/auth/context";
import { PageHeader } from "@/components/layout/page-header";
import { MachinesClient } from "@/components/machines/machines-client";
import type { Department, Machine } from "@/types/database";

export default async function MachinesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await requireAuthContext();
  const params = await searchParams;
  const supabase = await createClient();

  const [machinesRes, deptRes] = await Promise.all([
    supabase
      .from("machines")
      .select("*, departments(id, name, code)")
      .eq("organization_id", ctx.organizationId)
      .order("name"),
    supabase
      .from("departments")
      .select("*")
      .eq("organization_id", ctx.organizationId)
      .order("name"),
  ]);

  return (
    <div>
      <PageHeader
        title="Machine Registry"
        description="Manage industrial assets, locations, maintenance intervals, and machine QR labels."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Machines" },
        ]}
      />
      <MachinesClient
        initialMachines={(machinesRes.data ?? []) as Machine[]}
        departments={(deptRes.data ?? []) as Department[]}
        canManage={canManageMachines(ctx.role)}
        initialSearch={params.q || ""}
      />
    </div>
  );
}
