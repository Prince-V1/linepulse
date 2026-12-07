import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, CalendarClock, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { extractProfile, fetchOrgMembers } from "@/lib/supabase/queries";
import { canManageMachines, requireAuthContext } from "@/lib/auth/context";
import { formatDateTime, formatDuration, formatShortDate } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  IncidentStatusBadge,
  MachineStatusBadge,
  MaintenanceStatusBadge,
  PriorityBadge,
} from "@/components/ui/status-badge";
import { MachineQrCard } from "@/components/machines/machine-qr-card";
import { MachineDetailActions } from "@/components/machines/machine-detail-client";
import type { Department, Incident, Machine, MaintenanceTask } from "@/types/database";

export default async function MachineDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireAuthContext();
  const supabase = await createClient();

  const [
    machineRes,
    deptsRes,
    memberOptions,
    assignmentsRes,
    incidentsRes,
    pmTasksRes,
  ] = await Promise.all([
    supabase
      .from("machines")
      .select("*, departments(id, name, code)")
      .eq("id", id)
      .eq("organization_id", ctx.organizationId)
      .maybeSingle(),
    supabase
      .from("departments")
      .select("*")
      .eq("organization_id", ctx.organizationId)
      .order("name"),
    fetchOrgMembers(supabase, ctx.organizationId),
    supabase
      .from("machine_assignments")
      .select("user_id, assignment_type, profiles(id, full_name, email)")
      .eq("machine_id", id)
      .eq("organization_id", ctx.organizationId),
    supabase
      .from("incidents")
      .select("*")
      .eq("machine_id", id)
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("maintenance_tasks")
      .select("*, maintenance_schedules(title)")
      .eq("machine_id", id)
      .eq("organization_id", ctx.organizationId)
      .order("due_at", { ascending: false })
      .limit(15),
  ]);

  const machine = machineRes.data as Machine | null;
  if (!machine) {
    notFound();
  }

  const assignments = (assignmentsRes.data ?? []).map((a) => ({
    user_id: String(a.user_id),
    assignment_type: a.assignment_type as
      | "primary_operator"
      | "backup_operator"
      | "lead_technician",
    profiles: extractProfile(a.profiles),
  }));

  const incidents = (incidentsRes.data ?? []) as Incident[];
  const pmTasks = (pmTasksRes.data ?? []) as Array<
    MaintenanceTask & { maintenance_schedules?: { title: string } | null }
  >;

  return (
    <div>
      <PageHeader
        title={`${machine.machine_code} — ${machine.name}`}
        description={`${machine.category} · ${machine.factory_location || "Shop Floor"}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Machines", href: "/machines" },
          { label: machine.machine_code },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="accent" size="sm" className="no-print">
              <Link href={`/incidents?new=1&machineId=${machine.id}`}>
                <AlertTriangle className="h-3.5 w-3.5" />
                Report Breakdown
              </Link>
            </Button>
            <MachineDetailActions
              machine={machine}
              departments={(deptsRes.data ?? []) as Department[]}
              members={memberOptions}
              initialAssignments={assignments.map((a) => ({
                user_id: a.user_id,
                assignment_type: a.assignment_type,
              }))}
              canManage={canManageMachines(ctx.role)}
            />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Specs + History */}
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Asset Specifications</CardTitle>
                <CardDescription>Verified machine registry profile</CardDescription>
              </div>
              <MachineStatusBadge status={machine.operational_status} />
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-3 text-xs">
                <div>
                  <dt className="text-[#5C6670] uppercase font-semibold">Department</dt>
                  <dd className="mt-1 font-medium text-[#171A1D]">
                    {machine.departments?.name || "Unassigned"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5C6670] uppercase font-semibold">Manufacturer</dt>
                  <dd className="mt-1 font-medium text-[#171A1D]">
                    {machine.manufacturer || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5C6670] uppercase font-semibold">Model Number</dt>
                  <dd className="mt-1 font-medium text-[#171A1D]">
                    {machine.model_number || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5C6670] uppercase font-semibold">Serial Number</dt>
                  <dd className="mt-1 font-mono font-medium text-[#171A1D]">
                    {machine.serial_number || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5C6670] uppercase font-semibold">Installed</dt>
                  <dd className="mt-1 font-medium text-[#171A1D]">
                    {formatShortDate(machine.installation_date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#5C6670] uppercase font-semibold">PM Interval</dt>
                  <dd className="mt-1 font-medium text-[#171A1D]">
                    Every {machine.maintenance_interval_days} days ({machine.operating_hours_per_day}h/day)
                  </dd>
                </div>
              </dl>
              {machine.description ? (
                <div className="mt-4 border-t border-[#ECEEE9] pt-3 text-xs text-[#424B54]">
                  {machine.description}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#F28B35]" />
                Assigned Operators & Technicians
              </CardTitle>
            </CardHeader>
            <CardContent>
              {assignments.length === 0 ? (
                <p className="text-xs text-[#5C6670]">
                  No operators or technicians explicitly assigned to this machine.
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {assignments.map((a) => (
                    <div
                      key={a.user_id}
                      className="flex items-center justify-between rounded border border-[#D8DDE2] bg-[#F5F6F4] px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-[#171A1D]">
                        {a.profiles?.full_name || a.profiles?.email}
                      </span>
                      <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#5C6670] border border-[#D8DDE2]">
                        {a.assignment_type.replace("_", " ")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#F28B35]" />
                Incident History ({incidents.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {incidents.length === 0 ? (
                <p className="text-xs text-[#5C6670]">
                  No breakdowns logged for this machine.
                </p>
              ) : (
                <div className="divide-y divide-[#ECEEE9]">
                  {incidents.map((inc) => (
                    <Link
                      key={inc.id}
                      href={`/incidents/${inc.id}`}
                      className="flex flex-col gap-1 py-2.5 hover:bg-[#F5F6F4] px-2 -mx-2 rounded sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold">
                            {inc.incident_code}
                          </span>
                          <span className="text-xs font-medium">{inc.title}</span>
                        </div>
                        <div className="text-[11px] text-[#5C6670]">
                          {inc.problem_category} · {formatDateTime(inc.downtime_started_at)}
                          {inc.downtime_minutes
                            ? ` · Downtime ${formatDuration(inc.downtime_minutes)}`
                            : ""}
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

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[#F28B35]" />
                Preventive Maintenance History ({pmTasks.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pmTasks.length === 0 ? (
                <p className="text-xs text-[#5C6670]">
                  No preventive maintenance tasks generated for this machine yet.
                </p>
              ) : (
                <div className="divide-y divide-[#ECEEE9]">
                  {pmTasks.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between py-2.5 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-[#171A1D]">
                          {t.maintenance_schedules?.title || t.task_code}
                        </div>
                        <div className="text-[11px] text-[#5C6670]">
                          Due {formatDateTime(t.due_at)}
                        </div>
                      </div>
                      <MaintenanceStatusBadge status={t.status} />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Printable QR Label */}
        <div className="lg:col-span-4">
          <MachineQrCard
            machineName={machine.name}
            machineCode={machine.machine_code}
            factoryLocation={machine.factory_location}
            qrToken={machine.qr_token}
          />
        </div>
      </div>
    </div>
  );
}
