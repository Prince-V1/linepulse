import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Cpu,
  QrCode,
  Timer,
  Wrench,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";
import { fetchOrgMembers } from "@/lib/supabase/queries";
import { syncMaintenanceIfStale } from "@/lib/maintenance/sync";
import type {
  IncidentMetricRow,
  MachineMetricRow,
  MaintenanceTaskMetricRow,
  WorkOrderMetricRow,
} from "@/lib/analytics/metrics";
import {
  computeOperationalMetrics,
  resolveDateWindow,
} from "@/lib/analytics/metrics";
import { formatDateTime, formatDuration, formatRelativeTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  IncidentStatusBadge,
  MaintenanceStatusBadge,
  PriorityBadge,
} from "@/components/ui/status-badge";
import { DateRangeBar } from "@/components/dashboard/date-range-bar";
import {
  DowntimeTrendChart,
  MachineStatusChart,
} from "@/components/dashboard/dashboard-charts";

type DashboardIncidentRow = IncidentMetricRow & {
  incident_code: string;
  priority: string;
  title: string;
  machines?: {
    id: string;
    name: string;
    machine_code: string;
    factory_location?: string;
  } | null;
};

type DashboardWorkOrderRow = WorkOrderMetricRow & {
  assigned_to: string | null;
};

type DashboardPmRow = MaintenanceTaskMetricRow & {
  task_code: string;
  completed_at: string | null;
  updated_at: string;
  actual_duration_minutes: number | null;
  machines?: { id: string; name: string; machine_code: string } | null;
  maintenance_schedules?: { title: string } | null;
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string; error?: string }>;
}) {
  const ctx = await requireAuthContext();
  const params = await searchParams;
  const window = resolveDateWindow(params.range, params.from, params.to);
  const supabase = await createClient();

  // Throttled server-side preventive maintenance sync (5-min cooldown per org)
  await syncMaintenanceIfStale(supabase, ctx.organizationId);

  const [machinesRes, incidentsRes, workOrdersRes, pmTasksRes, membersRes] =
    await Promise.all([
      supabase
        .from("machines")
        .select("id, name, machine_code, operational_status, operating_hours_per_day")
        .eq("organization_id", ctx.organizationId)
        .order("name"),
      supabase
        .from("incidents")
        .select(
          "id, incident_code, machine_id, problem_category, priority, status, title, downtime_started_at, resolved_at, downtime_minutes, created_at, machines(id, name, machine_code, factory_location)"
        )
        .eq("organization_id", ctx.organizationId)
        .order("created_at", { ascending: false })
        .limit(250),
      supabase
        .from("work_orders")
        .select("id, assigned_to, status, actual_duration_minutes, completed_at, updated_at")
        .eq("organization_id", ctx.organizationId)
        .order("created_at", { ascending: false })
        .limit(250),
      supabase
        .from("maintenance_tasks")
        .select(
          "id, task_code, status, due_at, completed_at, updated_at, actual_duration_minutes, machines(id, name, machine_code), maintenance_schedules(title)"
        )
        .eq("organization_id", ctx.organizationId)
        .order("due_at", { ascending: true })
        .limit(200),
      fetchOrgMembers(supabase, ctx.organizationId),
    ]);

  const machines = (machinesRes.data ?? []) as unknown as MachineMetricRow[];
  const incidents = (incidentsRes.data ?? []) as unknown as DashboardIncidentRow[];
  const workOrders = (workOrdersRes.data ?? []) as unknown as DashboardWorkOrderRow[];
  const pmTasks = (pmTasksRes.data ?? []) as unknown as DashboardPmRow[];
  const members = membersRes;

  const hourlyLossRate = ctx.settings?.hourly_downtime_loss_rate ?? 450;
  const metrics = computeOperationalMetrics({
    machines,
    incidents,
    workOrders,
    maintenanceTasks: pmTasks,
    hourlyLossRate,
    window,
  });

  const statusSlices = [
    { name: "Operational", value: metrics.operationalMachines, color: "#23845B" },
    {
      name: "Under Maintenance",
      value: metrics.underMaintenanceMachines,
      color: "#D69B32",
    },
    { name: "Down", value: metrics.downMachines, color: "#D84D4D" },
  ];

  const recentIncidents = incidents.slice(0, 6);
  const criticalAlerts = incidents.filter(
    (i) =>
      !["resolved", "closed"].includes(i.status) &&
      (i.priority === "critical" || i.priority === "high")
  );
  const upcomingPm = pmTasks
    .filter((t) => ["scheduled", "due", "overdue", "in_progress"].includes(t.status))
    .slice(0, 6);
  const recentPmActivities = pmTasks
    .filter((t) => t.status === "completed")
    .sort(
      (a, b) =>
        new Date(b.completed_at || b.updated_at).getTime() -
        new Date(a.completed_at || a.updated_at).getTime()
    )
    .slice(0, 5);

  const technicians = members.filter((m) => m.role === "technician");
  const technicianWorkload = technicians.map((tech) => {
    const activeWOs = workOrders.filter(
      (w) =>
        w.assigned_to === tech.user_id &&
        ["open", "accepted", "in_progress"].includes(w.status)
    ).length;
    const completedWOs = workOrders.filter(
      (w) => w.assigned_to === tech.user_id && w.status === "completed"
    ).length;
    return {
      userId: tech.user_id,
      name: tech.full_name || tech.email || "Technician",
      activeWOs,
      completedWOs,
    };
  });

  return (
    <div>
      <PageHeader
        title="Plant Operations Overview"
        description={`${ctx.organization.name} · Reporting window: ${window.label}`}
        breadcrumbs={[{ label: "Dashboard" }]}
        actions={
          <DateRangeBar
            currentPreset={window.preset}
            fromValue={params.from}
            toValue={params.to}
          />
        }
      />

      {params.error === "forbidden" ? (
        <div className="mb-4 rounded-md border border-[#D84D4D]/40 bg-[#D84D4D]/10 px-4 py-3 text-xs text-[#A42828]">
          Access restricted: your current role ({ctx.role}) does not have permission for that section.
        </div>
      ) : null}

      {/* Role-Focused Quick Actions */}
      {ctx.role === "operator" ? (
        <Card className="mb-6 border-[#F28B35]/40 bg-white">
          <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-semibold text-[#171A1D]">
                Shop-Floor Operator Console
              </div>
              <p className="text-xs text-[#5C6670]">
                Scan a machine QR code to inspect specifications or report a breakdown immediately.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline">
                <Link href="/scan">
                  <QrCode className="h-4 w-4" />
                  Scan Machine QR
                </Link>
              </Button>
              <Button asChild variant="accent">
                <Link href="/incidents?new=1">
                  <AlertTriangle className="h-4 w-4" />
                  Report Breakdown
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* 8 Core KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:gap-4">
        <KpiCard
          label="Total Machines"
          value={String(metrics.totalMachines)}
          sub="Active registered assets"
          icon={Cpu}
        />
        <KpiCard
          label="Operational"
          value={String(metrics.operationalMachines)}
          sub="Running normally"
          icon={CheckCircle2}
          tone="success"
        />
        <KpiCard
          label="Under Maintenance"
          value={String(metrics.underMaintenanceMachines)}
          sub="Scheduled or repair active"
          icon={Wrench}
          tone="warning"
        />
        <KpiCard
          label="Currently Down"
          value={String(metrics.downMachines)}
          sub="Halted production assets"
          icon={AlertOctagon}
          tone={metrics.downMachines > 0 ? "error" : "neutral"}
        />
        <KpiCard
          label="Open Incidents"
          value={String(metrics.openIncidentsCount)}
          sub="Unresolved breakdowns"
          icon={AlertTriangle}
          tone={metrics.openIncidentsCount > 0 ? "accent" : "neutral"}
        />
        <KpiCard
          label="Overdue PM"
          value={String(metrics.overdueMaintenanceCount)}
          sub="Past-due preventive tasks"
          icon={CalendarClock}
          tone={metrics.overdueMaintenanceCount > 0 ? "error" : "neutral"}
        />
        <KpiCard
          label="Total Downtime"
          value={formatDuration(metrics.totalDowntimeMinutes)}
          sub={window.label}
          icon={Clock}
        />
        <KpiCard
          label="Avg Repair (MTTR)"
          value={formatDuration(metrics.avgRepairDurationMinutes)}
          sub={
            metrics.completedRepairsCount > 0
              ? `${metrics.completedRepairsCount} completed repairs`
              : "No completed repairs in range"
          }
          icon={Timer}
        />
      </div>

      {/* Charts Row */}
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Machine Status Distribution</CardTitle>
            <CardDescription>Live asset state across departments</CardDescription>
          </CardHeader>
          <CardContent>
            <MachineStatusChart data={statusSlices} />
            <div className="mt-2 grid grid-cols-3 gap-2 border-t border-[#ECEEE9] pt-3 text-center text-xs">
              {statusSlices.map((s) => (
                <div key={s.name}>
                  <div className="font-bold text-[#171A1D]">{s.value}</div>
                  <div className="text-[11px] text-[#5C6670]">{s.name}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Downtime Trend ({window.label})</CardTitle>
            <CardDescription>
              Daily recorded breakdown minutes from database incident timestamps
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DowntimeTrendChart data={metrics.dailyDowntimeTrend} />
          </CardContent>
        </Card>
      </div>

      {/* Critical Alerts & Recent Breakdowns */}
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Critical & High Alerts</CardTitle>
              <CardDescription>Active high-priority stoppages</CardDescription>
            </div>
            <Link
              href="/incidents"
              className="text-xs font-semibold text-[#20272D] hover:text-[#F28B35]"
            >
              View all →
            </Link>
          </CardHeader>
          <CardContent>
            {criticalAlerts.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5C6670]">
                No open critical or high-priority incidents.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {criticalAlerts.slice(0, 5).map((inc) => (
                  <li
                    key={inc.id}
                    className="rounded-md border border-[#D84D4D]/25 bg-[#D84D4D]/5 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/incidents/${inc.id}`}
                        className="font-mono text-xs font-bold text-[#171A1D] hover:underline"
                      >
                        {inc.incident_code}
                      </Link>
                      <PriorityBadge priority={inc.priority} />
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#171A1D]">
                      {inc.title}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#5C6670]">
                      <span>
                        {inc.machines?.machine_code} · {inc.machines?.name}
                      </span>
                      <span>{formatRelativeTime(inc.downtime_started_at)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Breakdown Reports</CardTitle>
              <CardDescription>Latest machine faults logged on the floor</CardDescription>
            </div>
            <Link
              href="/incidents"
              className="text-xs font-semibold text-[#20272D] hover:text-[#F28B35]"
            >
              All incidents →
            </Link>
          </CardHeader>
          <CardContent>
            {recentIncidents.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5C6670]">
                No incidents recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-[#ECEEE9]">
                {recentIncidents.map((inc) => (
                  <Link
                    key={inc.id}
                    href={`/incidents/${inc.id}`}
                    className="flex flex-col gap-1 py-2.5 hover:bg-[#F5F6F4] px-2 -mx-2 rounded sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#20272D]">
                          {inc.incident_code}
                        </span>
                        <span className="truncate text-xs font-medium text-[#171A1D]">
                          {inc.title}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#5C6670]">
                        {inc.machines?.machine_code} · {inc.problem_category} ·{" "}
                        {formatDateTime(inc.downtime_started_at)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <PriorityBadge priority={inc.priority} />
                      <IncidentStatusBadge status={inc.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Upcoming PM, Recent PM Activity, Technician Workload */}
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Upcoming Preventive Maintenance</CardTitle>
              <CardDescription>Due and scheduled inspections</CardDescription>
            </div>
            <Link
              href="/maintenance"
              className="text-xs font-semibold text-[#20272D] hover:text-[#F28B35]"
            >
              Schedules →
            </Link>
          </CardHeader>
          <CardContent>
            {upcomingPm.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5C6670]">
                No upcoming preventive tasks scheduled.
              </p>
            ) : (
              <div className="divide-y divide-[#ECEEE9]">
                {upcomingPm.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#171A1D]">
                        {task.maintenance_schedules?.title || task.task_code}
                      </div>
                      <div className="text-[11px] text-[#5C6670]">
                        {task.machines?.machine_code} · Due {formatDateTime(task.due_at)}
                      </div>
                    </div>
                    <MaintenanceStatusBadge status={task.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Recent Maintenance Activities</CardTitle>
            <CardDescription>Completed PM inspections</CardDescription>
          </CardHeader>
          <CardContent>
            {recentPmActivities.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5C6670]">
                No completed maintenance tasks yet.
              </p>
            ) : (
              <div className="divide-y divide-[#ECEEE9]">
                {recentPmActivities.map((task) => (
                  <div key={task.id} className="py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#20272D]">
                        {task.task_code}
                      </span>
                      <span className="text-[11px] text-[#23845B] font-medium">
                        {formatDuration(task.actual_duration_minutes)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#171A1D]">
                      {task.maintenance_schedules?.title} ({task.machines?.machine_code})
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Technician Workload</CardTitle>
            <CardDescription>Active vs completed work orders</CardDescription>
          </CardHeader>
          <CardContent>
            {technicianWorkload.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5C6670]">
                No technicians assigned yet.
              </p>
            ) : (
              <div className="space-y-3">
                {technicianWorkload.map((t) => (
                  <div key={t.userId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#171A1D] truncate">
                        {t.name}
                      </span>
                      <span className="text-[#5C6670] shrink-0">
                        {t.activeWOs} active · {t.completedWOs} done
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E8ECEF]">
                      <div
                        className="h-full bg-[#F28B35]"
                        style={{
                          width: `${Math.min(100, t.activeWOs * 20)}%`,
                        }}
                      />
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

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = "neutral",
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "neutral" | "success" | "warning" | "error" | "accent";
}) {
  const accentColors = {
    neutral: "text-[#20272D] bg-[#E8ECEF]",
    success: "text-[#23845B] bg-[#23845B]/12",
    warning: "text-[#8A6112] bg-[#D69B32]/15",
    error: "text-[#D84D4D] bg-[#D84D4D]/12",
    accent: "text-[#9B4D0D] bg-[#F28B35]/18",
  }[tone];

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6670]">
            {label}
          </span>
          <div className={`flex h-7 w-7 items-center justify-center rounded ${accentColors}`}>
            <Icon className="h-3.5 w-3.5" />
          </div>
        </div>
        <div className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-[#171A1D]">
          {value}
        </div>
        <div className="mt-0.5 truncate text-[11px] text-[#5C6670]">{sub}</div>
      </CardContent>
    </Card>
  );
}
