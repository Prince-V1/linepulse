"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, Edit3, Save, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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
import type { Department, Machine } from "@/types/database";

interface MemberOption {
  user_id: string;
  role: string;
  full_name: string;
  email: string;
}

interface AssignmentRow {
  user_id: string;
  assignment_type: "primary_operator" | "backup_operator" | "lead_technician";
}

interface MachineDetailActionsProps {
  machine: Machine;
  departments: Department[];
  members: MemberOption[];
  initialAssignments: AssignmentRow[];
  canManage: boolean;
}

export function MachineDetailActions({
  machine,
  departments,
  members,
  initialAssignments,
  canManage,
}: MachineDetailActionsProps) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: machine.name,
    machine_code: machine.machine_code,
    category: machine.category,
    manufacturer: machine.manufacturer || "",
    model_number: machine.model_number || "",
    serial_number: machine.serial_number || "",
    factory_location: machine.factory_location || "",
    department_id: machine.department_id || "",
    operational_status: machine.operational_status,
    maintenance_interval_days: String(machine.maintenance_interval_days),
    operating_hours_per_day: String(machine.operating_hours_per_day),
    description: machine.description || "",
  });

  const [assignments, setAssignments] = useState<AssignmentRow[]>(initialAssignments);
  const [newUserId, setNewUserId] = useState(members[0]?.user_id ?? "");
  const [newAssignType, setNewAssignType] = useState<
    "primary_operator" | "backup_operator" | "lead_technician"
  >("primary_operator");

  if (!canManage) return null;

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/machines/${machine.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          maintenance_interval_days: Number(form.maintenance_interval_days),
          operating_hours_per_day: Number(form.operating_hours_per_day),
          department_id: form.department_id || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Update failed");
        return;
      }
      toast.success("Machine updated");
      setEditOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    setSaving(true);
    try {
      const nextStatus =
        machine.operational_status === "archived" ? "operational" : "archived";
      const res = await fetch(`/api/machines/${machine.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operational_status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to update archive state");
        return;
      }
      toast.success(
        nextStatus === "archived" ? "Machine archived" : "Machine restored"
      );
      setArchiveOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  function addAssignment() {
    if (!newUserId) return;
    if (assignments.some((a) => a.user_id === newUserId)) {
      setAssignments((prev) =>
        prev.map((a) =>
          a.user_id === newUserId ? { ...a, assignment_type: newAssignType } : a
        )
      );
    } else {
      setAssignments((prev) => [
        ...prev,
        { user_id: newUserId, assignment_type: newAssignType },
      ]);
    }
  }

  async function handleSaveAssignments() {
    setSaving(true);
    try {
      const res = await fetch(`/api/machines/${machine.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignments }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to save assignments");
        return;
      }
      toast.success("Operator & technician assignments updated");
      setAssignOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <UserPlus className="h-3.5 w-3.5" />
            Assign Staff
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Operators & Lead Technicians</DialogTitle>
            <DialogDescription>
              Link plant personnel responsible for {machine.machine_code}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select
                value={newUserId}
                onChange={(e) => setNewUserId(e.target.value)}
                className="flex-1"
              >
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.full_name || m.email} ({m.role})
                  </option>
                ))}
              </Select>
              <Select
                value={newAssignType}
                onChange={(e) =>
                  setNewAssignType(
                    e.target.value as
                      | "primary_operator"
                      | "backup_operator"
                      | "lead_technician"
                  )
                }
                className="sm:w-44"
              >
                <option value="primary_operator">Primary Operator</option>
                <option value="backup_operator">Backup Operator</option>
                <option value="lead_technician">Lead Technician</option>
              </Select>
              <Button type="button" variant="secondary" onClick={addAssignment}>
                Add
              </Button>
            </div>

            <Card>
              <CardHeader className="py-2.5">
                <CardTitle className="text-xs">Assigned Personnel</CardTitle>
                <CardDescription className="text-[11px]">
                  Click Save to apply changes
                </CardDescription>
              </CardHeader>
              <CardContent className="p-3 space-y-2">
                {assignments.length === 0 ? (
                  <p className="text-xs text-[#5C6670]">No personnel assigned.</p>
                ) : (
                  assignments.map((a) => {
                    const m = members.find((x) => x.user_id === a.user_id);
                    return (
                      <div
                        key={a.user_id}
                        className="flex items-center justify-between rounded border border-[#ECEEE9] px-3 py-1.5 text-xs"
                      >
                        <div>
                          <span className="font-medium">
                            {m?.full_name || m?.email || a.user_id}
                          </span>
                          <span className="ml-2 text-[#5C6670]">
                            ({a.assignment_type.replace("_", " ")})
                          </span>
                        </div>
                        <button
                          type="button"
                          className="text-xs text-[#D84D4D] hover:underline"
                          onClick={() =>
                            setAssignments((prev) =>
                              prev.filter((x) => x.user_id !== a.user_id)
                            )
                          }
                        >
                          Remove
                        </button>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="accent"
              onClick={handleSaveAssignments}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Assignments"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Edit3 className="h-3.5 w-3.5" />
            Edit Machine
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit {machine.machine_code}</DialogTitle>
            <DialogDescription>Update machine specs and operational metadata.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Code</Label>
                <Input
                  value={form.machine_code}
                  onChange={(e) =>
                    setForm({ ...form, machine_code: e.target.value.toUpperCase() })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select
                  value={form.department_id}
                  onChange={(e) =>
                    setForm({ ...form, department_id: e.target.value })
                  }
                >
                  <option value="">Unassigned</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Location</Label>
                <Input
                  value={form.factory_location}
                  onChange={(e) =>
                    setForm({ ...form, factory_location: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Operational Status</Label>
                <Select
                  value={form.operational_status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      operational_status: e.target.value as Machine["operational_status"],
                    })
                  }
                >
                  <option value="operational">Operational</option>
                  <option value="under_maintenance">Under Maintenance</option>
                  <option value="down">Down</option>
                  <option value="archived">Archived</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Manufacturer</Label>
                <Input
                  value={form.manufacturer}
                  onChange={(e) =>
                    setForm({ ...form, manufacturer: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Model Number</Label>
                <Input
                  value={form.model_number}
                  onChange={(e) =>
                    setForm({ ...form, model_number: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>Serial Number</Label>
                <Input
                  value={form.serial_number}
                  onChange={(e) =>
                    setForm({ ...form, serial_number: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label>PM Interval (Days)</Label>
                <Input
                  type="number"
                  min={1}
                  value={form.maintenance_interval_days}
                  onChange={(e) =>
                    setForm({ ...form, maintenance_interval_days: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="accent" disabled={saving}>
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={archiveOpen} onOpenChange={setArchiveOpen}>
        <DialogTrigger asChild>
          <Button variant="secondary" size="sm">
            <Archive className="h-3.5 w-3.5" />
            {machine.operational_status === "archived" ? "Restore" : "Archive"}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {machine.operational_status === "archived"
                ? `Restore ${machine.machine_code}?`
                : `Archive ${machine.machine_code}?`}
            </DialogTitle>
            <DialogDescription>
              {machine.operational_status === "archived"
                ? "Restoring makes this machine active again across reports and maintenance."
                : "Archiving hides this machine from active floor operations while preserving full historical records."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setArchiveOpen(false)}>
              Cancel
            </Button>
            <Button
              variant={
                machine.operational_status === "archived"
                  ? "accent"
                  : "destructive"
              }
              onClick={handleArchive}
              disabled={saving}
            >
              {saving ? "Updating..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
