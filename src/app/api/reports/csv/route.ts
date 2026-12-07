import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { canManageIncidents, getAuthContext } from "@/lib/auth/context";
import { buildCsvContent } from "@/lib/utils";
import { computeIncidentDowntimeMinutes, resolveDateWindow } from "@/lib/analytics/metrics";
import type { Incident, Machine, MaintenanceTask, WorkOrder } from "@/types/database";

export async function GET(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageIncidents(ctx.role)) {
    return NextResponse.json(
      { error: "Only owners and supervisors can export operational reports" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "incidents";
  const window = resolveDateWindow(
    searchParams.get("range"),
    searchParams.get("from"),
    searchParams.get("to")
  );

  const supabase = await createClient();
  let csv = "";
  let filename = `linepulse-${type}.csv`;

  if (type === "incidents") {
    const { data } = await supabase
      .from("incidents")
      .select("*, machines(machine_code, name)")
      .eq("organization_id", ctx.organizationId)
      .gte("downtime_started_at", window.from.toISOString())
      .lte("downtime_started_at", window.to.toISOString())
      .order("downtime_started_at", { ascending: false });

    const rows = ((data ?? []) as Incident[]).map((inc) => [
      inc.incident_code,
      inc.machines?.machine_code || "",
      inc.machines?.name || "",
      inc.title,
      inc.problem_category,
      inc.priority,
      inc.status,
      inc.downtime_started_at,
      inc.resolved_at || "",
      computeIncidentDowntimeMinutes(inc),
    ]);

    csv = buildCsvContent(
      [
        "Incident Code",
        "Machine Code",
        "Machine Name",
        "Summary",
        "Category",
        "Priority",
        "Status",
        "Downtime Started",
        "Resolved At",
        "Downtime (Minutes)",
      ],
      rows
    );
    filename = `linepulse-incidents-${window.preset}.csv`;
  } else if (type === "machines") {
    const { data } = await supabase
      .from("machines")
      .select("*, departments(name)")
      .eq("organization_id", ctx.organizationId)
      .order("machine_code");

    const rows = ((data ?? []) as Machine[]).map((m) => [
      m.machine_code,
      m.name,
      m.category,
      m.departments?.name || "",
      m.factory_location,
      m.manufacturer,
      m.model_number,
      m.serial_number,
      m.operational_status,
      m.maintenance_interval_days,
    ]);

    csv = buildCsvContent(
      [
        "Machine Code",
        "Name",
        "Category",
        "Department",
        "Location",
        "Manufacturer",
        "Model",
        "Serial Number",
        "Status",
        "PM Interval (Days)",
      ],
      rows
    );
  } else if (type === "work-orders") {
    const { data } = await supabase
      .from("work_orders")
      .select("*, machines(machine_code, name)")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false });

    const rows = ((data ?? []) as WorkOrder[]).map((wo) => [
      wo.work_order_number,
      wo.machines?.machine_code || "",
      wo.machines?.name || "",
      wo.title,
      wo.priority,
      wo.status,
      wo.estimated_duration_minutes,
      wo.actual_duration_minutes ?? "",
      wo.due_date || "",
      wo.completed_at || "",
    ]);

    csv = buildCsvContent(
      [
        "Work Order #",
        "Machine Code",
        "Machine Name",
        "Title",
        "Priority",
        "Status",
        "Estimated (Min)",
        "Actual (Min)",
        "Due Date",
        "Completed At",
      ],
      rows
    );
  } else if (type === "maintenance") {
    const { data } = await supabase
      .from("maintenance_tasks")
      .select("*, machines(machine_code, name), maintenance_schedules(title)")
      .eq("organization_id", ctx.organizationId)
      .order("due_at", { ascending: false });

    const rows = ((data ?? []) as Array<
      MaintenanceTask & {
        machines?: { machine_code: string; name: string } | null;
        maintenance_schedules?: { title: string } | null;
      }
    >).map((t) => [
      t.task_code,
      t.machines?.machine_code || "",
      t.machines?.name || "",
      t.maintenance_schedules?.title || "",
      t.status,
      t.due_at,
      t.completed_at || "",
      t.actual_duration_minutes ?? "",
    ]);

    csv = buildCsvContent(
      [
        "Task Code",
        "Machine Code",
        "Machine Name",
        "Schedule Title",
        "Status",
        "Due At",
        "Completed At",
        "Duration (Min)",
      ],
      rows
    );
  } else {
    return NextResponse.json({ error: "Unsupported report type" }, { status: 400 });
  }

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
