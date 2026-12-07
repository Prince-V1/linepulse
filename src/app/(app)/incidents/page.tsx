import { createClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";
import { PageHeader } from "@/components/layout/page-header";
import { IncidentsClient } from "@/components/incidents/incidents-client";
import type { Incident, Machine } from "@/types/database";

export default async function IncidentsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; machineId?: string; q?: string }>;
}) {
  const ctx = await requireAuthContext();
  const params = await searchParams;
  const supabase = await createClient();

  const [incidentsRes, machinesRes] = await Promise.all([
    supabase
      .from("incidents")
      .select("*, machines(id, name, machine_code, factory_location)")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false }),
    supabase
      .from("machines")
      .select("*")
      .eq("organization_id", ctx.organizationId)
      .order("name"),
  ]);

  return (
    <div>
      <PageHeader
        title="Breakdown Incidents"
        description="Report machine faults, triage breakdowns, and track repair progress end-to-end."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Incidents" },
        ]}
      />
      <IncidentsClient
        initialIncidents={(incidentsRes.data ?? []) as Incident[]}
        machines={(machinesRes.data ?? []) as Machine[]}
        defaultOpenNew={params.new === "1"}
        defaultMachineId={params.machineId || ""}
        initialSearch={params.q || ""}
      />
    </div>
  );
}
