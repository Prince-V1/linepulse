import Link from "next/link";
import { Wrench } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/context";
import { formatDuration } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/layout/empty-state";
import type { Incident, WorkOrder } from "@/types/database";

export default async function TechniciansPage() {
  const ctx = await requireRole(["owner", "supervisor", "technician"]);
  const supabase = await createClient();

  const [techMembersRes, woRes, incRes] = await Promise.all([
    supabase
      .from("organization_members")
      .select("user_id, employee_code, shift, departments(name), profiles(id, full_name, email, phone, job_title)")
      .eq("organization_id", ctx.organizationId)
      .eq("is_active", true)
      .eq("role", "technician"),
    supabase
      .from("work_orders")
      .select("*")
      .eq("organization_id", ctx.organizationId),
    supabase
      .from("incidents")
      .select("*")
      .eq("organization_id", ctx.organizationId),
  ]);

  const techs = (techMembersRes.data ?? []) as unknown as Array<{
    user_id: string;
    employee_code: string | null;
    shift: string | null;
    departments: { name: string } | null;
    profiles: {
      id: string;
      full_name: string;
      email: string;
      phone: string | null;
      job_title: string | null;
    } | null;
  }>;
  const workOrders = (woRes.data ?? []) as WorkOrder[];
  const incidents = (incRes.data ?? []) as Incident[];

  return (
    <div>
      <PageHeader
        title="Maintenance Technicians"
        description="Live technician workload, assigned incidents, and completed repair throughput."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Technicians" },
        ]}
      />

      {techs.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No technicians registered"
          description="Invite or add maintenance technicians from the Admin Team & Roles console."
          action={
            ctx.role === "owner" ? (
              <Button asChild variant="accent">
                <Link href="/admin/users">Manage Team</Link>
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {techs.map((tech) => {
            const techWOs = workOrders.filter((w) => w.assigned_to === tech.user_id);
            const activeWOs = techWOs.filter((w) =>
              ["open", "accepted", "in_progress"].includes(w.status)
            );
            const completedWOs = techWOs.filter((w) => w.status === "completed");
            const durations = completedWOs
              .map((w) => w.actual_duration_minutes)
              .filter((d): d is number => d !== null && d > 0);
            const avgRepair =
              durations.length > 0
                ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
                : null;
            const activeIncidents = incidents.filter(
              (i) =>
                i.assigned_to === tech.user_id &&
                !["resolved", "closed"].includes(i.status)
            );

            return (
              <Card key={tech.user_id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle>
                        {tech.profiles?.full_name || tech.profiles?.email}
                      </CardTitle>
                      <CardDescription>
                        {tech.profiles?.job_title || "Maintenance Technician"} ·{" "}
                        {tech.shift || "Day Shift"}
                      </CardDescription>
                    </div>
                    {tech.employee_code ? (
                      <Badge variant="outline">{tech.employee_code}</Badge>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="grid grid-cols-3 gap-2 rounded bg-[#F5F6F4] p-2.5 text-center">
                    <div>
                      <div className="text-base font-bold text-[#171A1D]">
                        {activeWOs.length}
                      </div>
                      <div className="text-[10px] text-[#5C6670] uppercase">
                        Active WOs
                      </div>
                    </div>
                    <div>
                      <div className="text-base font-bold text-[#23845B]">
                        {completedWOs.length}
                      </div>
                      <div className="text-[10px] text-[#5C6670] uppercase">
                        Completed
                      </div>
                    </div>
                    <div>
                      <div className="text-base font-bold text-[#20272D]">
                        {formatDuration(avgRepair)}
                      </div>
                      <div className="text-[10px] text-[#5C6670] uppercase">
                        Avg Repair
                      </div>
                    </div>
                  </div>
                  <div className="flex justify-between text-[#5C6670]">
                    <span>Active Assigned Incidents</span>
                    <span className="font-semibold text-[#171A1D]">
                      {activeIncidents.length}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#5C6670]">
                    <span>Department</span>
                    <span className="font-medium text-[#171A1D]">
                      {tech.departments?.name || "Maintenance"}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
