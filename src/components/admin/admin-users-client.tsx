"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { RoleBadge } from "@/components/ui/status-badge";
import { formatDateTime } from "@/lib/utils";
import type { Department, UserRole } from "@/types/database";

interface MemberRow {
  id: string;
  user_id: string;
  role: UserRole;
  department_id: string | null;
  employee_code: string | null;
  is_active: boolean;
  profiles: { full_name: string; email: string } | null;
  departments: { name: string } | null;
}

interface InviteRow {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  invite_token: string;
  accepted_at: string | null;
  expires_at: string;
}

export function AdminUsersClient({
  initialMembers,
  initialInvites,
  departments,
  currentUserId,
}: {
  initialMembers: MemberRow[];
  initialInvites: InviteRow[];
  departments: Department[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [members, setMembers] = useState<MemberRow[]>(initialMembers);
  const [invites, setInvites] = useState<InviteRow[]>(initialInvites);
  const [openAdd, setOpenAdd] = useState(false);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("operator");
  const [departmentId, setDepartmentId] = useState(departments[0]?.id ?? "");
  const [employeeCode, setEmployeeCode] = useState("");

  async function handleInviteEmployee(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          role,
          department_id: departmentId || null,
          employee_code: employeeCode,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to invite employee");
        return;
      }

      if (json.invitation) {
        setInvites((prev) => [json.invitation, ...prev]);
      }
      setOpenAdd(false);
      setFullName("");
      setEmail("");
      setEmployeeCode("");
      toast.success(
        json.mode === "created"
          ? "Employee account created"
          : "Invitation created — copy the join link below"
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(memberId: string, nextRole: UserRole) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ member_id: memberId, role: nextRole }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Role update failed");
      return;
    }
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, role: nextRole } : m))
    );
    toast.success("Member role updated");
  }

  async function handleToggleActive(memberId: string, isActive: boolean) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ member_id: memberId, is_active: isActive }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Status update failed");
      return;
    }
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, is_active: isActive } : m))
    );
    toast.success(isActive ? "Member activated" : "Member deactivated");
  }

  function copyInviteUrl(token: string) {
    const url = `${window.location.origin}/register?invite=${token}`;
    navigator.clipboard.writeText(url);
    toast.success("Invite link copied to clipboard");
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Dialog open={openAdd} onOpenChange={setOpenAdd}>
          <DialogTrigger asChild>
            <Button variant="accent">
              <UserPlus className="h-4 w-4" />
              Invite Employee
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite Factory Employee</DialogTitle>
              <DialogDescription>
                Assigns a fixed organization role. Invites bind strictly to the invited email address.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleInviteEmployee} className="space-y-3">
              <div className="space-y-1.5">
                <Label>Full Name *</Label>
                <Input
                  placeholder="Samira Patel"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Work Email *</Label>
                <Input
                  type="email"
                  placeholder="samira@factory.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Role *</Label>
                  <Select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                  >
                    <option value="operator">Machine Operator</option>
                    <option value="technician">Maintenance Technician</option>
                    <option value="supervisor">Production Supervisor</option>
                    <option value="owner">Factory Owner</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Employee Code</Label>
                  <Input
                    placeholder="EMP-014"
                    value={employeeCode}
                    onChange={(e) => setEmployeeCode(e.target.value.toUpperCase())}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </Select>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpenAdd(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="accent" disabled={saving}>
                  {saving ? "Creating..." : "Create Invitation"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active & Inactive Team Members ({members.length})</CardTitle>
          <CardDescription>
            Manage operational roles and account access
          </CardDescription>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Code</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Access</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((m) => {
              const isSelf = m.user_id === currentUserId;
              return (
                <TableRow key={m.id}>
                  <TableCell className="text-xs">
                    <div className="font-semibold text-[#171A1D]">
                      {m.profiles?.full_name || "Employee"}
                      {isSelf ? (
                        <span className="ml-1.5 text-[10px] text-[#5C6670]">
                          (You)
                        </span>
                      ) : null}
                    </div>
                    <div className="text-[11px] text-[#5C6670]">
                      {m.profiles?.email}
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {m.employee_code || "—"}
                  </TableCell>
                  <TableCell className="text-xs text-[#424B54]">
                    {m.departments?.name || "—"}
                  </TableCell>
                  <TableCell>
                    {isSelf ? (
                      <RoleBadge role={m.role} />
                    ) : (
                      <Select
                        value={m.role}
                        onChange={(e) =>
                          handleRoleChange(m.id, e.target.value as UserRole)
                        }
                        className="h-8 w-40 text-xs"
                      >
                        <option value="operator">Operator</option>
                        <option value="technician">Technician</option>
                        <option value="supervisor">Supervisor</option>
                        <option value="owner">Factory Owner</option>
                      </Select>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={m.is_active ? "success" : "secondary"}>
                      {m.is_active ? "Active" : "Suspended"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {!isSelf ? (
                      <Button
                        size="sm"
                        variant={m.is_active ? "outline" : "secondary"}
                        onClick={() => handleToggleActive(m.id, !m.is_active)}
                      >
                        {m.is_active ? "Suspend" : "Activate"}
                      </Button>
                    ) : (
                      <span className="text-[11px] text-[#7B8591]">Protected</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pending Employee Invitations ({invites.length})</CardTitle>
          <CardDescription>
            Share the onboarding link with invited team members
          </CardDescription>
        </CardHeader>
        <CardContent>
          {invites.length === 0 ? (
            <p className="text-xs text-[#5C6670]">No pending invitations.</p>
          ) : (
            <div className="divide-y divide-[#ECEEE9]">
              {invites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#171A1D]">
                      {inv.full_name}
                    </span>{" "}
                    <span className="text-[#5C6670]">({inv.email})</span>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#5C6670]">
                      <RoleBadge role={inv.role} />
                      <span>Expires {formatDateTime(inv.expires_at)}</span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyInviteUrl(inv.invite_token)}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy Join Link
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
