import Link from "next/link";
import { AlertTriangle, CalendarClock, Cpu, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  IncidentStatusBadge,
  MachineStatusBadge,
  MaintenanceStatusBadge,
  PriorityBadge,
} from "@/components/ui/status-badge";
import type { Incident, Machine, MaintenanceTask } from "@/types/database";

export default async function QrMachineResolutionPage({
  params,
}: {
  params: Promise<{ qrToken: string }>;
}) {
  const { qrToken } = await params;
  const ctx = await requireAuthContext();
  const supabase = await createClient();

  // RLS guarantees only machines belonging to the user's organization can be retrieved
  const { data: machineData } = await supabase
    .from("machines")
    .select("*, departments(id, name, code)")
    .eq("qr_token", qrToken)
    .eq("organization_id", ctx.organizationId)
    .maybeSingle();

  const machine = machineData as Machine | null;

  if (!machine) {
    return (
      <div>
        <PageHeader
          title="QR Tag Not Found"
          description="This QR asset token does not belong to your authorized factory workspace."
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "QR Scanner", href: "/scan" },
            { label: "Access Denied" },
          ]}
        />
        <Card className="max-w-lg">
          <CardContent className="flex flex-col items-start gap-3 py-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#D84D4D]">
              <ShieldAlert className="h-5 w-5" />
              Invalid or unauthorized machine tag
            </div>
            <p className="text-xs text-[#5C6670]">
              LinePulse enforces strict organization-level isolation on all QR tokens.
              Verify you are signed into the correct factory account.
            </p>
            <Button asChild variant="outline">
              <Link href="/scan">Scan Another Tag</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const [openIncidentsRes, upcomingPmRes] = await Promise.all([
    supabase
      .from("incidents")
      .select("*")
      .eq("machine_id", machine.id)
      .eq("organization_id", ctx.organizationId)
      .not("status", "in", "(resolved,closed)")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("maintenance_tasks")
      .select("*, maintenance_schedules(title)")
      .eq("machine_id", machine.id)
      .eq("organization_id", ctx.organizationId)
      .in("status", ["due", "overdue", "scheduled", "in_progress"])
      .order("due_at", { ascending: true })
      .limit(5),
  ]);

  const openIncidents = (openIncidentsRes.data ?? []) as Incident[];
  const upcomingPm = (upcomingPmRes.data ?? []) as Array<
    MaintenanceTask & { maintenance_schedules?: { title: string } | null }
  >;

  return (
    <div>
      <PageHeader
        title={`${machine.machine_code} — ${machine.name}`}
        description={`Verified QR Asset Profile · ${machine.factory_location}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "QR Scanner", href: "/scan" },
          { label: machine.machine_code },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="lg">
              <Link href={`/machines/${machine.id}`}>
                <Cpu className="h-4 w-4" />
                Full Asset Specs
              </Link>
            </Button>
            <Button asChild variant="accent" size="lg">
              <Link href={`/incidents?new=1&machineId=${machine.id}`}>
                <AlertTriangle className="h-4 w-4" />
                Report Breakdown Now
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Machine Status</CardTitle>
              <CardDescription>{machine.category}</CardDescription>
            </div>
            <MachineStatusBadge status={machine.operational_status} />
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex justify-between border-b border-[#ECEEE9] pb-2">
              <span className="text-[#5C6670]">Department</span>
              <span className="font-medium">{machine.departments?.name || "—"}</span>
            </div>
            <div className="flex justify-between border-b border-[#ECEEE9] pb-2">
              <span className="text-[#5C6670]">Location</span>
              <span className="font-medium">{machine.factory_location}</span>
            </div>
            <div className="flex justify-between border-b border-[#ECEEE9] pb-2">
              <span className="text-[#5C6670]">Model / Serial</span>
              <span className="font-mono">
                {machine.model_number || "—"} / {machine.serial_number || "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C6670]">PM Cycle</span>
              <span className="font-medium">
                Every {machine.maintenance_interval_days} days
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#F28B35]" />
              Active Incidents on This Machine ({openIncidents.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {openIncidents.length === 0 ? (
              <p className="text-xs text-[#5C6670]">
                No open breakdowns on this machine right now.
              </p>
            ) : (
              <div className="divide-y divide-[#ECEEE9]">
                {openIncidents.map((inc) => (
                  <Link
                    key={inc.id}
                    href={`/incidents/${inc.id}`}
                    className="flex items-center justify-between py-2.5 hover:bg-[#F5F6F4] px-2 -mx-2 rounded"
                  >
                    <div>
                      <div className="font-mono text-xs font-bold">
                        {inc.incident_code} — {inc.title}
                      </div>
                      <div className="text-[11px] text-[#5C6670]">
                        Reported {formatDateTime(inc.downtime_started_at)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={inc.priority} />
                      <IncidentStatusBadge status={inc.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-12">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#F28B35]" />
              Upcoming Preventive Maintenance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingPm.length === 0 ? (
              <p className="text-xs text-[#5C6670]">
                No due or upcoming preventive maintenance tasks.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {upcomingPm.map((pm) => (
                  <div
                    key={pm.id}
                    className="rounded border border-[#D8DDE2] bg-[#F5F6F4] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold">{pm.task_code}</span>
                      <MaintenanceStatusBadge status={pm.status} />
                    </div>
                    <div className="mt-1 font-medium text-[#171A1D]">
                      {pm.maintenance_schedules?.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#5C6670]">
                      Due {formatDateTime(pm.due_at)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
