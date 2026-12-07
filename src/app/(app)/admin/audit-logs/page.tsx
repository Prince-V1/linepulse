import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth/context";
import { formatDateTime } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/layout/empty-state";
import type { AuditLog } from "@/types/database";

export default async function AdminAuditLogsPage() {
  const ctx = await requireRole(["owner"]);
  const supabase = await createClient();

  const [logsRes, membersRes] = await Promise.all([
    supabase
      .from("audit_logs")
      .select("*")
      .eq("organization_id", ctx.organizationId)
      .order("created_at", { ascending: false })
      .limit(150),
    supabase
      .from("organization_members")
      .select("user_id, profiles(full_name, email)")
      .eq("organization_id", ctx.organizationId),
  ]);

  const logs = (logsRes.data ?? []) as AuditLog[];
  const actorMap = new Map(
    ((membersRes.data ?? []) as unknown as Array<{
      user_id: string;
      profiles: { full_name: string; email: string } | null;
    }>).map((m) => [
      m.user_id,
      m.profiles?.full_name || m.profiles?.email || m.user_id,
    ])
  );

  return (
    <div>
      <PageHeader
        title="Security & Audit Logs"
        description="Append-only record of machine changes, incident actions, role updates, and settings edits."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Admin", href: "/admin" },
          { label: "Audit Logs" },
        ]}
      />

      {logs.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No audit events recorded"
          description="Administrative and operational actions appear here automatically."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Metadata</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="font-mono text-xs text-[#5C6670] whitespace-nowrap">
                    {formatDateTime(log.created_at)}
                  </TableCell>
                  <TableCell className="text-xs font-medium">
                    {log.actor_id ? actorMap.get(log.actor_id) || "User" : "System"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{log.action}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-[#424B54]">
                    {log.entity_type}
                  </TableCell>
                  <TableCell className="max-w-md truncate font-mono text-[11px] text-[#5C6670]">
                    {JSON.stringify(log.metadata)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
