import { subDays, startOfDay, endOfDay, format, eachDayOfInterval } from "date-fns";

export type MachineMetricRow = {
  id: string;
  name: string;
  machine_code: string;
  operational_status: string;
  operating_hours_per_day: number;
};

export type IncidentMetricRow = {
  id: string;
  machine_id: string;
  problem_category: string;
  status: string;
  downtime_started_at: string;
  resolved_at: string | null;
  downtime_minutes: number | null;
  created_at: string;
};

export type WorkOrderMetricRow = {
  id: string;
  status: string;
  actual_duration_minutes: number | null;
  completed_at: string | null;
  updated_at: string;
};

export type MaintenanceTaskMetricRow = {
  id: string;
  status: string;
  due_at: string;
};

export type DateRangePreset = "today" | "7d" | "30d" | "90d" | "custom";

export interface DateWindow {
  preset: DateRangePreset;
  from: Date;
  to: Date;
  label: string;
}

export function resolveDateWindow(
  presetParam?: string | null,
  fromParam?: string | null,
  toParam?: string | null
): DateWindow {
  const now = new Date();
  const preset = (["today", "7d", "30d", "90d", "custom"].includes(
    presetParam || ""
  )
    ? presetParam
    : "30d") as DateRangePreset;

  if (preset === "today") {
    return {
      preset,
      from: startOfDay(now),
      to: endOfDay(now),
      label: "Today",
    };
  }
  if (preset === "7d") {
    return {
      preset,
      from: startOfDay(subDays(now, 6)),
      to: endOfDay(now),
      label: "Last 7 days",
    };
  }
  if (preset === "90d") {
    return {
      preset,
      from: startOfDay(subDays(now, 89)),
      to: endOfDay(now),
      label: "Last 90 days",
    };
  }
  if (preset === "custom" && fromParam && toParam) {
    const f = new Date(fromParam);
    const t = new Date(toParam);
    if (!Number.isNaN(f.getTime()) && !Number.isNaN(t.getTime()) && f <= t) {
      return {
        preset: "custom",
        from: startOfDay(f),
        to: endOfDay(t),
        label: `${format(f, "MMM d")} – ${format(t, "MMM d, yyyy")}`,
      };
    }
  }
  return {
    preset: "30d",
    from: startOfDay(subDays(now, 29)),
    to: endOfDay(now),
    label: "Last 30 days",
  };
}

export interface ComputedOperationalMetrics {
  totalMachines: number;
  operationalMachines: number;
  underMaintenanceMachines: number;
  downMachines: number;
  openIncidentsCount: number;
  overdueMaintenanceCount: number;
  totalDowntimeMinutes: number;
  avgRepairDurationMinutes: number | null;
  completedRepairsCount: number;
  mtbfHours: number | null;
  mtbfNote: string;
  maintenanceCompliancePct: number | null;
  dueMaintenanceCount: number;
  completedMaintenanceCount: number;
  estimatedDowntimeCost: number;
  recurringFailures: Array<{
    machineId: string;
    machineName: string;
    machineCode: string;
    category: string;
    count: number;
    downtimeMinutes: number;
  }>;
  categoryDistribution: Array<{
    category: string;
    count: number;
    downtimeMinutes: number;
  }>;
  dailyDowntimeTrend: Array<{
    date: string;
    downtimeMinutes: number;
    incidents: number;
  }>;
  machinePerformance: Array<{
    machineId: string;
    machineCode: string;
    machineName: string;
    incidentsCount: number;
    downtimeMinutes: number;
  }>;
}

export function computeIncidentDowntimeMinutes(
  incident: Pick<IncidentMetricRow, "downtime_minutes" | "downtime_started_at" | "resolved_at" | "status">,
  referenceNow: Date = new Date()
): number {
  if (
    typeof incident.downtime_minutes === "number" &&
    incident.downtime_minutes >= 0
  ) {
    return incident.downtime_minutes;
  }
  const start = new Date(incident.downtime_started_at);
  if (Number.isNaN(start.getTime())) return 0;

  if (incident.resolved_at) {
    const end = new Date(incident.resolved_at);
    if (!Number.isNaN(end.getTime())) {
      return Math.max(0, Math.round((end.getTime() - start.getTime()) / 60000));
    }
  }
  if (!["resolved", "closed"].includes(incident.status)) {
    return Math.max(
      0,
      Math.round((referenceNow.getTime() - start.getTime()) / 60000)
    );
  }
  return 0;
}

export function computeOperationalMetrics(params: {
  machines: MachineMetricRow[];
  incidents: IncidentMetricRow[];
  workOrders: WorkOrderMetricRow[];
  maintenanceTasks: MaintenanceTaskMetricRow[];
  hourlyLossRate: number;
  window: DateWindow;
  now?: Date;
}): ComputedOperationalMetrics {
  const {
    machines,
    incidents,
    workOrders,
    maintenanceTasks,
    hourlyLossRate,
    window,
    now = new Date(),
  } = params;

  const activeMachines = machines.filter(
    (m) => m.operational_status !== "archived"
  );
  const machineMap = new Map(activeMachines.map((m) => [m.id, m]));

  const operationalMachines = activeMachines.filter(
    (m) => m.operational_status === "operational"
  ).length;
  const underMaintenanceMachines = activeMachines.filter(
    (m) => m.operational_status === "under_maintenance"
  ).length;
  const downMachines = activeMachines.filter(
    (m) => m.operational_status === "down"
  ).length;

  const openIncidentsCount = incidents.filter(
    (i) => !["resolved", "closed"].includes(i.status)
  ).length;

  const overdueMaintenanceCount = maintenanceTasks.filter(
    (t) =>
      t.status === "overdue" ||
      (["scheduled", "due"].includes(t.status) && new Date(t.due_at) < now)
  ).length;

  // Filter incidents & maintenance tasks within selected date window
  const windowIncidents = incidents.filter((inc) => {
    const ts = new Date(inc.downtime_started_at || inc.created_at);
    return ts >= window.from && ts <= window.to;
  });

  let totalDowntimeMinutes = 0;
  for (const inc of windowIncidents) {
    totalDowntimeMinutes += computeIncidentDowntimeMinutes(inc, now);
  }

  // MTTR: based on completed repairs (resolved/closed incidents with duration OR completed work orders with actual_duration_minutes)
  const completedWOs = workOrders.filter((wo) => {
    if (wo.status !== "completed" || wo.actual_duration_minutes === null) return false;
    const completedTs = wo.completed_at ? new Date(wo.completed_at) : new Date(wo.updated_at);
    return completedTs >= window.from && completedTs <= window.to;
  });

  const resolvedIncidents = windowIncidents.filter(
    (i) => ["resolved", "closed"].includes(i.status) && (i.downtime_minutes ?? 0) > 0
  );

  let avgRepairDurationMinutes: number | null = null;
  let completedRepairsCount = 0;

  if (completedWOs.length > 0) {
    const totalRepairMins = completedWOs.reduce(
      (sum, wo) => sum + (wo.actual_duration_minutes ?? 0),
      0
    );
    completedRepairsCount = completedWOs.length;
    avgRepairDurationMinutes = Math.round(totalRepairMins / completedWOs.length);
  } else if (resolvedIncidents.length > 0) {
    const totalRepairMins = resolvedIncidents.reduce(
      (sum, inc) => sum + computeIncidentDowntimeMinutes(inc, now),
      0
    );
    completedRepairsCount = resolvedIncidents.length;
    avgRepairDurationMinutes = Math.round(
      totalRepairMins / resolvedIncidents.length
    );
  }

  // MTBF: Only calculate when reliable operating-time and failure-event data exist (>= 2 failures and known operating hours)
  const windowDays = Math.max(
    1,
    Math.ceil((window.to.getTime() - window.from.getTime()) / 86400000)
  );
  let mtbfHours: number | null = null;
  let mtbfNote = "Requires >= 2 recorded failure events and machine operating hours";

  if (activeMachines.length > 0 && windowIncidents.length >= 2) {
    const totalScheduledOperatingHours = activeMachines.reduce(
      (sum, m) => sum + Number(m.operating_hours_per_day || 0) * windowDays,
      0
    );
    const totalDowntimeHours = totalDowntimeMinutes / 60;
    const actualOperatingHours = Math.max(
      0,
      totalScheduledOperatingHours - totalDowntimeHours
    );
    if (actualOperatingHours > 0) {
      mtbfHours = Number((actualOperatingHours / windowIncidents.length).toFixed(1));
      mtbfNote = `Based on ${windowIncidents.length} failure events across ${activeMachines.length} active machines`;
    }
  }

  // Maintenance Compliance: completed tasks / due tasks in selected period
  const dueTasksInWindow = maintenanceTasks.filter((t) => {
    const due = new Date(t.due_at);
    return due >= window.from && due <= window.to && t.status !== "skipped";
  });
  const completedInWindow = dueTasksInWindow.filter(
    (t) => t.status === "completed"
  );
  const maintenanceCompliancePct =
    dueTasksInWindow.length > 0
      ? Math.round((completedInWindow.length / dueTasksInWindow.length) * 100)
      : null;

  // Estimated Downtime Cost
  const estimatedDowntimeCost = Number(
    ((totalDowntimeMinutes / 60) * Number(hourlyLossRate || 0)).toFixed(2)
  );

  // Recurring Failures (count >= 2 for same machine + category)
  const recurringMap = new Map<
    string,
    {
      machineId: string;
      machineName: string;
      machineCode: string;
      category: string;
      count: number;
      downtimeMinutes: number;
    }
  >();

  const categoryMap = new Map<string, { count: number; downtimeMinutes: number }>();
  const machinePerfMap = new Map<
    string,
    { machineId: string; machineCode: string; machineName: string; incidentsCount: number; downtimeMinutes: number }
  >();

  for (const inc of windowIncidents) {
    const mins = computeIncidentDowntimeMinutes(inc, now);
    const m = machineMap.get(inc.machine_id);
    const machineName = m?.name ?? "Unknown Machine";
    const machineCode = m?.machine_code ?? "N/A";

    const rKey = `${inc.machine_id}:${inc.problem_category}`;
    const existingR = recurringMap.get(rKey) ?? {
      machineId: inc.machine_id,
      machineName,
      machineCode,
      category: inc.problem_category,
      count: 0,
      downtimeMinutes: 0,
    };
    existingR.count += 1;
    existingR.downtimeMinutes += mins;
    recurringMap.set(rKey, existingR);

    const existingCat = categoryMap.get(inc.problem_category) ?? {
      count: 0,
      downtimeMinutes: 0,
    };
    existingCat.count += 1;
    existingCat.downtimeMinutes += mins;
    categoryMap.set(inc.problem_category, existingCat);

    const existingMach = machinePerfMap.get(inc.machine_id) ?? {
      machineId: inc.machine_id,
      machineCode,
      machineName,
      incidentsCount: 0,
      downtimeMinutes: 0,
    };
    existingMach.incidentsCount += 1;
    existingMach.downtimeMinutes += mins;
    machinePerfMap.set(inc.machine_id, existingMach);
  }

  const recurringFailures = Array.from(recurringMap.values())
    .filter((item) => item.count >= 2)
    .sort((a, b) => b.count - a.count || b.downtimeMinutes - a.downtimeMinutes);

  const categoryDistribution = Array.from(categoryMap.entries())
    .map(([category, stats]) => ({
      category,
      count: stats.count,
      downtimeMinutes: stats.downtimeMinutes,
    }))
    .sort((a, b) => b.count - a.count);

  const machinePerformance = Array.from(machinePerfMap.values()).sort(
    (a, b) => b.downtimeMinutes - a.downtimeMinutes
  );

  // Daily downtime trend across window (cap at 31 days for readable daily chart; group if >31)
  const intervalDays = eachDayOfInterval({
    start: startOfDay(window.from),
    end: startOfDay(window.to),
  });
  const dayBuckets = new Map<string, { downtimeMinutes: number; incidents: number }>();
  for (const d of intervalDays) {
    dayBuckets.set(format(d, "yyyy-MM-dd"), { downtimeMinutes: 0, incidents: 0 });
  }
  for (const inc of windowIncidents) {
    const key = format(new Date(inc.downtime_started_at || inc.created_at), "yyyy-MM-dd");
    const bucket = dayBuckets.get(key);
    if (bucket) {
      bucket.downtimeMinutes += computeIncidentDowntimeMinutes(inc, now);
      bucket.incidents += 1;
    }
  }
  const dailyDowntimeTrend = Array.from(dayBuckets.entries())
    .slice(-30)
    .map(([isoDate, vals]) => ({
      date: format(new Date(`${isoDate}T00:00:00`), "MMM d"),
      downtimeMinutes: vals.downtimeMinutes,
      incidents: vals.incidents,
    }));

  return {
    totalMachines: activeMachines.length,
    operationalMachines,
    underMaintenanceMachines,
    downMachines,
    openIncidentsCount,
    overdueMaintenanceCount,
    totalDowntimeMinutes,
    avgRepairDurationMinutes,
    completedRepairsCount,
    mtbfHours,
    mtbfNote,
    maintenanceCompliancePct,
    dueMaintenanceCount: dueTasksInWindow.length,
    completedMaintenanceCount: completedInWindow.length,
    estimatedDowntimeCost,
    recurringFailures,
    categoryDistribution,
    dailyDowntimeTrend,
    machinePerformance,
  };
}
