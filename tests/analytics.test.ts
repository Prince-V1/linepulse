import { describe, expect, it } from "vitest";
import {
  computeOperationalMetrics,
  resolveDateWindow,
} from "@/lib/analytics/metrics";
import type { Incident, Machine, MaintenanceTask, WorkOrder } from "@/types/database";

const baseDate = new Date("2026-12-07T12:00:00Z");

const sampleMachines: Machine[] = [
  {
    id: "m1",
    organization_id: "org1",
    department_id: null,
    name: "CNC Mill 01",
    machine_code: "CNC-01",
    category: "CNC Machining",
    manufacturer: "Haas",
    model_number: "VF-4",
    serial_number: "SN1",
    installation_date: "2024-01-10",
    factory_location: "Bay 1",
    operational_status: "operational",
    maintenance_interval_days: 30,
    operating_hours_per_day: 16,
    description: "",
    qr_token: "token1",
    archived_at: null,
    created_by: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "m2",
    organization_id: "org1",
    department_id: null,
    name: "Hydraulic Press",
    machine_code: "HYD-02",
    category: "Hydraulic Press",
    manufacturer: "Schuler",
    model_number: "HP-200",
    serial_number: "SN2",
    installation_date: "2024-03-10",
    factory_location: "Bay 2",
    operational_status: "down",
    maintenance_interval_days: 30,
    operating_hours_per_day: 16,
    description: "",
    qr_token: "token2",
    archived_at: null,
    created_by: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

describe("Operational Metrics Engine", () => {
  it("returns null MTTR and MTBF when no completed repairs or <2 failures exist", () => {
    const window = resolveDateWindow("30d");
    const metrics = computeOperationalMetrics({
      machines: sampleMachines,
      incidents: [],
      workOrders: [],
      maintenanceTasks: [],
      hourlyLossRate: 500,
      window,
      now: baseDate,
    });

    expect(metrics.totalMachines).toBe(2);
    expect(metrics.operationalMachines).toBe(1);
    expect(metrics.downMachines).toBe(1);
    expect(metrics.avgRepairDurationMinutes).toBeNull();
    expect(metrics.mtbfHours).toBeNull();
    expect(metrics.maintenanceCompliancePct).toBeNull();
    expect(metrics.totalDowntimeMinutes).toBe(0);
    expect(metrics.estimatedDowntimeCost).toBe(0);
  });

  it("computes total downtime, MTTR, MTBF, recurring failures, compliance, and cost accurately", () => {
    const now = new Date();
    const twoHoursAgo = new Date(now.getTime() - 120 * 60_000).toISOString();
    const oneHourAgo = new Date(now.getTime() - 60 * 60_000).toISOString();

    const incidents: Incident[] = [
      {
        id: "i1",
        organization_id: "org1",
        incident_code: "INC-2026-0001",
        machine_id: "m1",
        reported_by: "u1",
        assigned_to: "u2",
        problem_category: "mechanical",
        priority: "high",
        status: "resolved",
        title: "Spindle bearing slip",
        fault_description: "Abnormal vibration",
        fault_photo_path: null,
        diagnosis_notes: null,
        resolution_notes: null,
        reopen_reason: null,
        downtime_started_at: twoHoursAgo,
        acknowledged_at: null,
        assigned_at: null,
        started_at: null,
        resolved_at: oneHourAgo,
        closed_at: null,
        downtime_minutes: 60,
        idempotency_key: null,
        created_at: twoHoursAgo,
        updated_at: oneHourAgo,
      },
      {
        id: "i2",
        organization_id: "org1",
        incident_code: "INC-2026-0002",
        machine_id: "m1",
        reported_by: "u1",
        assigned_to: "u2",
        problem_category: "mechanical",
        priority: "critical",
        status: "resolved",
        title: "Spindle belt failure",
        fault_description: "Belt snapped",
        fault_photo_path: null,
        diagnosis_notes: null,
        resolution_notes: null,
        reopen_reason: null,
        downtime_started_at: twoHoursAgo,
        acknowledged_at: null,
        assigned_at: null,
        started_at: null,
        resolved_at: oneHourAgo,
        closed_at: null,
        downtime_minutes: 120,
        idempotency_key: null,
        created_at: twoHoursAgo,
        updated_at: oneHourAgo,
      },
    ];

    const workOrders: WorkOrder[] = [
      {
        id: "w1",
        organization_id: "org1",
        work_order_number: "WO-2026-0001",
        incident_id: "i1",
        maintenance_task_id: null,
        machine_id: "m1",
        assigned_to: "u2",
        created_by: "u3",
        priority: "high",
        status: "completed",
        title: "Replace bearing",
        task_description: "",
        due_date: null,
        estimated_duration_minutes: 60,
        actual_duration_minutes: 50,
        repair_notes: "Done",
        completion_photo_path: null,
        accepted_at: null,
        started_at: null,
        completed_at: oneHourAgo,
        created_at: twoHoursAgo,
        updated_at: oneHourAgo,
      },
      {
        id: "w2",
        organization_id: "org1",
        work_order_number: "WO-2026-0002",
        incident_id: "i2",
        maintenance_task_id: null,
        machine_id: "m1",
        assigned_to: "u2",
        created_by: "u3",
        priority: "critical",
        status: "completed",
        title: "Replace spindle belt",
        task_description: "",
        due_date: null,
        estimated_duration_minutes: 90,
        actual_duration_minutes: 110,
        repair_notes: "Done",
        completion_photo_path: null,
        accepted_at: null,
        started_at: null,
        completed_at: oneHourAgo,
        created_at: twoHoursAgo,
        updated_at: oneHourAgo,
      },
    ];

    const pmTasks: MaintenanceTask[] = [
      {
        id: "p1",
        organization_id: "org1",
        schedule_id: "s1",
        machine_id: "m1",
        assigned_to: "u2",
        task_code: "PM-1",
        status: "completed",
        due_at: oneHourAgo,
        completed_at: now.toISOString(),
        completed_by: "u2",
        actual_duration_minutes: 30,
        checklist_results: [],
        completion_notes: "",
        created_at: twoHoursAgo,
        updated_at: now.toISOString(),
      },
      {
        id: "p2",
        organization_id: "org1",
        schedule_id: "s1",
        machine_id: "m2",
        assigned_to: "u2",
        task_code: "PM-2",
        status: "overdue",
        due_at: oneHourAgo,
        completed_at: null,
        completed_by: null,
        actual_duration_minutes: null,
        checklist_results: [],
        completion_notes: "",
        created_at: twoHoursAgo,
        updated_at: twoHoursAgo,
      },
    ];

    const window = resolveDateWindow("7d");
    const metrics = computeOperationalMetrics({
      machines: sampleMachines,
      incidents,
      workOrders,
      maintenanceTasks: pmTasks,
      hourlyLossRate: 400,
      window,
      now,
    });

    expect(metrics.totalDowntimeMinutes).toBe(180);
    expect(metrics.avgRepairDurationMinutes).toBe(80); // (50 + 110) / 2
    expect(metrics.estimatedDowntimeCost).toBe(1200); // 3 hrs * $400
    expect(metrics.maintenanceCompliancePct).toBe(50); // 1 of 2
    expect(metrics.recurringFailures.length).toBe(1);
    expect(metrics.recurringFailures[0].count).toBe(2);
    expect(metrics.mtbfHours).not.toBeNull();
  });
});
