import { createClient } from "@/lib/supabase/server";
import { fetchOrgMembers } from "@/lib/supabase/queries";
import { requireAuthContext } from "@/lib/auth/context";
import { syncMaintenanceIfStale } from "@/lib/maintenance/sync";
import { PageHeader } from "@/components/layout/page-header";
import { MaintenanceClient } from "@/components/maintenance/maintenance-client";
import type {
  Machine,
  MaintenanceChecklistItem,
  MaintenanceSchedule,
  MaintenanceTask,
} from "@/types/database";

export default async function MaintenancePage() {
  const ctx = await requireAuthContext();
  const supabase = await createClient();

  await syncMaintenanceIfStale(supabase, ctx.organizationId);

  const [schedulesRes, tasksRes, checklistsRes, machinesRes, technicians] =
    await Promise.all([
      supabase
        .from("maintenance_schedules")
        .select("*, machines(id, name, machine_code)")
        .eq("organization_id", ctx.organizationId)
        .order("next_due_at", { ascending: true }),
      supabase
        .from("maintenance_tasks")
        .select(
          "*, machines(id, name, machine_code), maintenance_schedules(title, estimated_duration_minutes)"
        )
        .eq("organization_id", ctx.organizationId)
        .order("due_at", { ascending: true }),
      supabase
        .from("maintenance_checklists")
        .select("*")
        .eq("organization_id", ctx.organizationId)
        .order("item_order", { ascending: true }),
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
        title="Preventive Maintenance"
        description="Configure recurring inspection schedules, checklists, and track overdue or upcoming tasks."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Preventive Maintenance" },
        ]}
      />
      <MaintenanceClient
        initialSchedules={(schedulesRes.data ?? []) as MaintenanceSchedule[]}
        initialTasks={(tasksRes.data ?? []) as MaintenanceTask[]}
        checklists={(checklistsRes.data ?? []) as MaintenanceChecklistItem[]}
        machines={(machinesRes.data ?? []) as Machine[]}
        technicians={technicians}
        role={ctx.role}
      />
    </div>
  );
}
