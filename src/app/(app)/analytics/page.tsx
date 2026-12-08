import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Clock,
  DollarSign,
  Download,
  Gauge,
  Repeat,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/context";
import {
  computeOperationalMetrics,
  resolveDateWindow,
  type IncidentMetricRow,
  type MachineMetricRow,
  type MaintenanceTaskMetricRow,
  type WorkOrderMetricRow,
} from "@/lib/analytics/metrics";
import { formatCurrency, formatDuration } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DateRangeBar } from "@/components/dashboard/date-range-bar";
import { DowntimeTrendChart } from "@/components/dashboard/dashboard-charts";
import {
  CategoryDistributionChart,
  IncidentFrequencyChart,
  MachineDowntimeBarChart,
} from "@/components/analytics/analytics-charts";

type AnalyticsIncidentRow = IncidentMetricRow & {
  incident_code: string;
};

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  const ctx = await requireRole(["owner", "supervisor"]);
  const params = await searchParams;
  const window = resolveDateWindow(params.range, params.from, params.to);
  const supabase = await createClient();

  const [machinesRes, incidentsRes, workOrdersRes, pmTasksRes] = await Promise.all([
    supabase
      .from("machines")
      .select("id, name, machine_code, operational_status, operating_hours_per_day")
      .eq("organization_id", ctx.organizationId),
    supabase
      .from("incidents")
      .select("id, incident_code, machine_id, problem_category, status, downtime_started_at, resolved_at, downtime_minutes, created_at")
      .eq("organization_id", ctx.organizationId)
      .gte("downtime_started_at", window.from.toISOString())
      .lte("downtime_started_at", window.to.toISOString()),
    supabase
      .from("work_orders")
      .select("id, status, actual_duration_minutes, completed_at, updated_at")
      .eq("organization_id", ctx.organizationId)
      .gte("created_at", window.from.toISOString()),
    supabase
      .from("maintenance_tasks")
      .select("id, status, due_at")
      .eq("organization_id", ctx.organizationId)
      .gte("due_at", window.from.toISOString())
      .lte("due_at", window.to.toISOString()),
  ]);

  const machines = (machinesRes.data ?? []) as unknown as MachineMetricRow[];
  const incidents = (incidentsRes.data ?? []) as unknown as AnalyticsIncidentRow[];
  const workOrders = (workOrdersRes.data ?? []) as unknown as WorkOrderMetricRow[];
  const pmTasks = (pmTasksRes.data ?? []) as unknown as MaintenanceTaskMetricRow[];

  const hourlyLossRate = ctx.settings?.hourly_downtime_loss_rate ?? 450;
  const currency = ctx.settings?.currency_code ?? "USD";

  const metrics = computeOperationalMetrics({
    machines,
    incidents,
    workOrders,
    maintenanceTasks: pmTasks,
    hourlyLossRate,
    window,
  });

  // Grounded Operational Recommendations (strictly citing verified records & timeframe)
  const insights: Array<{
    fact: string;
    suggestion: string;
    records: string[];
  }> = [];

  for (const rf of metrics.recurringFailures.slice(0, 3)) {
    const matchingCodes = incidents
      .filter(
        (i) =>
          i.machine_id === rf.machineId && i.problem_category === rf.category
      )
      .slice(0, 5)
      .map((i) => i.incident_code);

    insights.push({
      fact: `Observed ${rf.count} ${rf.category} breakdowns on ${rf.machineCode} (${rf.machineName}) totaling ${formatDuration(rf.downtimeMinutes)} downtime during ${window.label}.`,
      suggestion: `Suggested action: Review preventive maintenance checklist intervals for ${rf.category} components on ${rf.machineCode} and verify spare part stock.`,
      records: matchingCodes,
    });
  }

  return (
    <div>
      <PageHeader
        title="Operational Analytics"
        description={`Reliability, downtime cost estimates, and recurring failure patterns (${window.label})`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Analytics" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DateRangeBar
              currentPreset={window.preset}
              fromValue={params.from}
              toValue={params.to}
            />
            <Button asChild variant="outline" size="sm">
              <a
                href={`/api/reports/csv?type=incidents&range=${window.preset}${
                  params.from ? `&from=${encodeURIComponent(params.from)}` : ""
                }${params.to ? `&to=${encodeURIComponent(params.to)}` : ""}`}
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </a>
            </Button>
          </div>
        }
      />

      {/* Core Reliability KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-[#5C6670]">
              <span>Total Downtime</span>
              <Clock className="h-4 w-4 text-[#F28B35]" />
            </div>
            <div className="mt-2 text-2xl font-bold">
              {formatDuration(metrics.totalDowntimeMinutes)}
            </div>
            <div className="mt-1 text-[11px] text-[#5C6670]">
              From recorded breakdown events
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-[#5C6670]">
              <span>MTTR</span>
              <BarChart3 className="h-4 w-4 text-[#20272D]" />
            </div>
            <div className="mt-2 text-2xl font-bold">
              {formatDuration(metrics.avgRepairDurationMinutes)}
            </div>
            <div className="mt-1 text-[11px] text-[#5C6670]">
              {metrics.completedRepairsCount > 0
                ? `Mean across ${metrics.completedRepairsCount} repairs`
                : "Unavailable (0 completed repairs)"}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-[#5C6670]">
              <span>MTBF</span>
              <Gauge className="h-4 w-4 text-[#23845B]" />
            </div>
            <div className="mt-2 text-2xl font-bold">
              {metrics.mtbfHours !== null ? `${metrics.mtbfHours}h` : "—"}
            </div>
            <div className="mt-1 text-[11px] text-[#5C6670]">
              {metrics.mtbfNote}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-[#5C6670]">
              <span>PM Compliance</span>
              <ShieldCheck className="h-4 w-4 text-[#23845B]" />
            </div>
            <div className="mt-2 text-2xl font-bold">
              {metrics.maintenanceCompliancePct !== null
                ? `${metrics.maintenanceCompliancePct}%`
                : "—"}
            </div>
            <div className="mt-1 text-[11px] text-[#5C6670]">
              {metrics.dueMaintenanceCount > 0
                ? `${metrics.completedMaintenanceCount} of ${metrics.dueMaintenanceCount} due tasks`
                : "No PM tasks due in range"}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase text-[#5C6670]">
              <span>Est. Downtime Cost</span>
              <DollarSign className="h-4 w-4 text-[#D84D4D]" />
            </div>
            <div className="mt-2 text-2xl font-bold">
              {formatCurrency(metrics.estimatedDowntimeCost, currency)}
            </div>
            <div className="mt-1 text-[11px] text-[#5C6670]">
              Estimate @ {formatCurrency(hourlyLossRate, currency)}/hr
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Daily Downtime Trend</CardTitle>
            <CardDescription>Minutes lost per day ({window.label})</CardDescription>
          </CardHeader>
          <CardContent>
            <DowntimeTrendChart data={metrics.dailyDowntimeTrend} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Incident Frequency Trend</CardTitle>
            <CardDescription>Daily breakdown reports ({window.label})</CardDescription>
          </CardHeader>
          <CardContent>
            <IncidentFrequencyChart data={metrics.dailyDowntimeTrend} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Machine Performance Comparison</CardTitle>
            <CardDescription>Downtime minutes by machine asset</CardDescription>
          </CardHeader>
          <CardContent>
            <MachineDowntimeBarChart data={metrics.machinePerformance} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Failure Category Distribution</CardTitle>
            <CardDescription>Breakdowns grouped by fault type</CardDescription>
          </CardHeader>
          <CardContent>
            <CategoryDistributionChart data={metrics.categoryDistribution} />
            <div className="mt-2 flex flex-wrap gap-2">
              {metrics.categoryDistribution.map((c) => (
                <Badge key={c.category} variant="outline">
                  {c.category}: {c.count}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recurring Failures & Grounded Maintenance Insights */}
      <div className="mt-6 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Repeat className="h-4 w-4 text-[#D84D4D]" />
              Recurring Failures
            </CardTitle>
            <CardDescription>
              Machines with 2+ breakdowns in the same failure category
            </CardDescription>
          </CardHeader>
          <CardContent>
            {metrics.recurringFailures.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5C6670]">
                No recurring failure clusters detected during {window.label}.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Machine</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Events</TableHead>
                    <TableHead>Downtime</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {metrics.recurringFailures.map((rf) => (
                    <TableRow key={`${rf.machineId}-${rf.category}`}>
                      <TableCell className="text-xs">
                        <Link
                          href={`/machines/${rf.machineId}`}
                          className="font-semibold hover:underline"
                        >
                          {rf.machineCode} — {rf.machineName}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs capitalize">
                        {rf.category}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-bold text-[#D84D4D]">
                        {rf.count}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {formatDuration(rf.downtimeMinutes)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#F28B35]" />
              Grounded Maintenance Insights
            </CardTitle>
            <CardDescription>
              Verified observations from {window.label} records clearly separated from recommendations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {insights.length === 0 ? (
              <div className="flex items-start gap-2 rounded border border-[#D8DDE2] bg-[#F5F6F4] p-3 text-xs text-[#5C6670]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F28B35]" />
                <span>
                  Insufficient recurring failure events in {window.label} to generate
                  pattern-level recommendations. All insights are derived strictly from
                  verified organization records.
                </span>
              </div>
            ) : (
              insights.map((ins, i) => (
                <div
                  key={i}
                  className="rounded-md border border-[#D8DDE2] bg-[#F5F6F4] p-3 text-xs space-y-1.5"
                >
                  <div>
                    <span className="font-semibold text-[#171A1D]">Verified Fact: </span>
                    <span className="text-[#20272D]">{ins.fact}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#9B4D0D]">Recommendation: </span>
                    <span className="text-[#424B54]">{ins.suggestion}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 pt-1">
                    <span className="text-[11px] text-[#5C6670]">Supporting records:</span>
                    {ins.records.map((code) => (
                      <Badge key={code} variant="outline">
                        {code}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
