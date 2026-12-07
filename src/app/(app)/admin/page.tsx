import Link from "next/link";
import { FileClock, Settings, ShieldCheck, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/context";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AdminDepartmentsCard } from "@/components/admin/admin-departments-card";
import type { AuditLog, Department } from "@/types/database";

export default async function AdminPage() {
  const ctx = await requireRole(["owner"]);
  const supabase = await createClient();

  const [membersRes, invitesRes, deptsRes, auditRes] = await Promise.all([
    supabase
      .from("organization_members")
      .select("id, is_active", { count: "exact" })
      .eq("organization_id", ctx.organizationId),
    supabase
      .from("organization_invitations")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", ctx.organizationId)
      .is("accepted_at", null),
    supabase
      .from("departments")
      .select("*")
      .eq("organization_id", ctx.organizationId)
      .order("name"),
    supabase
      .from("audit_logs")
      .select("*")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const activeMembers = (membersRes.data ?? []).filter((m) => m.is_active).length;
  const recentLogs = (auditRes.data ?? []) as AuditLog[];

  return (
    <div>
      <PageHeader
        title="Administration Console"
        description={`Owner governance, department structure, and security audit trail for ${ctx.organization.name}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Admin" },
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#F28B35]" />
              Team & Permissions
            </CardTitle>
            <CardDescription>
              {activeMembers} active members · {invitesRes.count ?? 0} pending invites
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="default" className="w-full">
              <Link href="/admin/users">Manage Employees</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileClock className="h-4 w-4 text-[#F28B35]" />
              Audit Trail
            </CardTitle>
            <CardDescription>
              Immutable log of administrative and operational events
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/admin/audit-logs">View Audit Logs</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-[#F28B35]" />
              Factory Parameters
            </CardTitle>
            <CardDescription>
              Downtime loss rate, currency, and alert channels
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/settings">Open Settings</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <AdminDepartmentsCard
            initialDepartments={(deptsRes.data ?? []) as Department[]}
          />
        </div>

        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#23845B]" />
                Recent Security & Operational Events
              </CardTitle>
            </div>
            <Link
              href="/admin/audit-logs"
              className="text-xs font-semibold text-[#20272D] hover:text-[#F28B35]"
            >
              Full log →
            </Link>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-[#ECEEE9] text-xs">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <span className="font-mono font-semibold text-[#171A1D]">
                      {log.action}
                    </span>
                    <span className="ml-2 text-[#5C6670]">{log.entity_type}</span>
                  </div>
                  <span className="text-[11px] text-[#5C6670]">
                    {formatDateTime(log.created_at)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
