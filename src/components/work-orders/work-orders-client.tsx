"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ClipboardList,
  PackagePlus,
  Play,
  Plus,
  Search,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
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
import { PriorityBadge, WorkOrderStatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/layout/empty-state";
import { ClearOperationsIllustration } from "@/components/illustrations/factory-vectors";
import { formatCurrency, formatDateTime, formatDuration } from "@/lib/utils";
import type { Machine, UserRole, WorkOrder, WorkOrderPart } from "@/types/database";

interface TechOption {
  user_id: string;
  full_name: string;
  email: string;
}

interface WorkOrdersClientProps {
  initialWorkOrders: WorkOrder[];
  initialParts: WorkOrderPart[];
  machines: Machine[];
  technicians: TechOption[];
  role: UserRole;
  currentUserId: string;
  currency: string;
  initialSearch?: string;
}

export function WorkOrdersClient({
  initialWorkOrders,
  initialParts,
  machines,
  technicians,
  role,
  currentUserId,
  currency,
  initialSearch = "",
}: WorkOrdersClientProps) {
  const router = useRouter();
  const isManager = role === "owner" || role === "supervisor";
  const activeMachines = useMemo(
    () => machines.filter((m) => m.operational_status !== "archived"),
    [machines]
  );

  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(initialWorkOrders);
  const [parts, setParts] = useState<WorkOrderPart[]>(initialParts);

  useEffect(() => {
    setWorkOrders(initialWorkOrders);
  }, [initialWorkOrders]);

  useEffect(() => {
    setParts(initialParts);
  }, [initialParts]);
  const [search, setSearch] = useState(initialSearch);
  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);
  const [statusFilter, setStatusFilter] = useState("active");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"created" | "due" | "priority">("created");

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedWo, setSelectedWo] = useState<WorkOrder | null>(null);
  const [saving, setSaving] = useState(false);

  // Create form
  const [newMachineId, setNewMachineId] = useState(activeMachines[0]?.id ?? "");
  const [newAssignedTo, setNewAssignedTo] = useState(technicians[0]?.user_id ?? "");
  const [newPriority, setNewPriority] = useState<WorkOrder["priority"]>("medium");
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newDue, setNewDue] = useState("");
  const [newEstMins, setNewEstMins] = useState("60");

  // Complete / Repair notes form
  const [repairNotes, setRepairNotes] = useState("");
  const [actualMins, setActualMins] = useState("");

  // Add part form
  const [partName, setPartName] = useState("");
  const [partNumber, setPartNumber] = useState("");
  const [partQty, setPartQty] = useState("1");
  const [partCost, setPartCost] = useState("0");

  const techMap = useMemo(
    () => new Map(technicians.map((t) => [t.user_id, t.full_name || t.email])),
    [technicians]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const priorityRank = { critical: 4, high: 3, medium: 2, low: 1 };
    return workOrders
      .filter((wo) => {
        if (
          statusFilter === "active" &&
          ["completed", "cancelled"].includes(wo.status)
        ) {
          return false;
        }
        if (
          statusFilter !== "all" &&
          statusFilter !== "active" &&
          wo.status !== statusFilter
        ) {
          return false;
        }
        if (priorityFilter !== "all" && wo.priority !== priorityFilter) {
          return false;
        }
        if (!q) return true;
        return (
          wo.work_order_number.toLowerCase().includes(q) ||
          wo.title.toLowerCase().includes(q) ||
          (wo.machines?.machine_code || "").toLowerCase().includes(q) ||
          (wo.machines?.name || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "priority") {
          return priorityRank[b.priority] - priorityRank[a.priority];
        }
        if (sortBy === "due") {
          return (
            new Date(a.due_date || "2099-01-01").getTime() -
            new Date(b.due_date || "2099-01-01").getTime()
          );
        }
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
  }, [workOrders, search, statusFilter, priorityFilter, sortBy]);

  async function handleCreateWo(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/work-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          machine_id: newMachineId,
          assigned_to: newAssignedTo || null,
          priority: newPriority,
          title: newTitle,
          task_description: newDesc,
          due_date: newDue || null,
          estimated_duration_minutes: Number(newEstMins) || 60,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to create work order");
        return;
      }
      setWorkOrders((prev) => [json.workOrder, ...prev]);
      setCreateOpen(false);
      setNewTitle("");
      setNewDesc("");
      toast.success(`Created ${json.workOrder.work_order_number}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function updateWoStatus(
    wo: WorkOrder,
    nextStatus: WorkOrder["status"],
    extra?: { repair_notes?: string; actual_duration_minutes?: number | null }
  ) {
    setSaving(true);
    try {
      const res = await fetch(`/api/work-orders/${wo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          ...extra,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Update failed");
        return;
      }
      setWorkOrders((prev) =>
        prev.map((w) => (w.id === wo.id ? json.workOrder : w))
      );
      if (selectedWo?.id === wo.id) {
        setSelectedWo(json.workOrder);
      }
      toast.success(`Work order updated to ${nextStatus.replace("_", " ")}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleAddPart(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedWo) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/work-orders/${selectedWo.id}/parts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          part_name: partName,
          part_number: partNumber,
          quantity: Number(partQty),
          unit_cost: Number(partCost),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to log spare part");
        return;
      }
      setParts((prev) => [json.part, ...prev]);
      setPartName("");
      setPartNumber("");
      setPartQty("1");
      setPartCost("0");
      toast.success("Spare part recorded");
    } finally {
      setSaving(false);
    }
  }

  function openWoModal(wo: WorkOrder) {
    setSelectedWo(wo);
    setRepairNotes(wo.repair_notes || "");
    setActualMins(
      wo.actual_duration_minutes !== null
        ? String(wo.actual_duration_minutes)
        : String(wo.estimated_duration_minutes)
    );
  }

  const selectedWoParts = selectedWo
    ? parts.filter((p) => p.work_order_id === selectedWo.id)
    : [];

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#7B8591]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search WO number, machine, task..."
                className="pl-8"
              />
            </div>

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40"
              aria-label="Filter status"
            >
              <option value="active">Active Work Orders</option>
              <option value="all">All Work Orders</option>
              <option value="open">Open</option>
              <option value="accepted">Accepted</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </Select>

            <Select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-36"
              aria-label="Filter priority"
            >
              <option value="all">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </Select>

            <Select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "created" | "due" | "priority")
              }
              className="w-36"
              aria-label="Sort work orders"
            >
              <option value="created">Sort: Newest</option>
              <option value="due">Sort: Due Date</option>
              <option value="priority">Sort: Priority</option>
            </Select>
          </div>

          {isManager ? (
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button variant="accent">
                  <Plus className="h-4 w-4" />
                  New Work Order
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Maintenance Work Order</DialogTitle>
                  <DialogDescription>
                    Assign a repair or inspection job directly to a technician.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateWo} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>Machine *</Label>
                    <Select
                      value={newMachineId}
                      onChange={(e) => setNewMachineId(e.target.value)}
                      required
                    >
                      {activeMachines.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.machine_code} — {m.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Assign Technician</Label>
                      <Select
                        value={newAssignedTo}
                        onChange={(e) => setNewAssignedTo(e.target.value)}
                      >
                        <option value="">Unassigned</option>
                        {technicians.map((t) => (
                          <option key={t.user_id} value={t.user_id}>
                            {t.full_name || t.email}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Priority</Label>
                      <Select
                        value={newPriority}
                        onChange={(e) =>
                          setNewPriority(e.target.value as WorkOrder["priority"])
                        }
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="critical">Critical</option>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Due Date</Label>
                      <Input
                        type="datetime-local"
                        value={newDue}
                        onChange={(e) => setNewDue(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Est. Duration (min)</Label>
                      <Input
                        type="number"
                        min={5}
                        value={newEstMins}
                        onChange={(e) => setNewEstMins(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Title *</Label>
                    <Input
                      placeholder="Replace hydraulic seal kit"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Task Instructions</Label>
                    <Textarea
                      placeholder="Lockout/tagout hydraulic accumulator before disassembly..."
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                    />
                  </div>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCreateOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" variant="accent" disabled={saving}>
                      Create Work Order
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          ) : null}
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          illustration={<ClearOperationsIllustration />}
          title="No work orders found"
          description="Adjust your filters or create a new maintenance work order."
        />
      ) : (
        <>
          <div className="grid gap-3 md:hidden">
            {filtered.map((wo) => (
              <Card key={wo.id}>
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold text-[#20272D]">
                        {wo.work_order_number}
                      </div>
                      <div className="text-sm font-semibold text-[#171A1D]">
                        {wo.title}
                      </div>
                      <div className="text-xs text-[#5C6670]">
                        {wo.machines?.machine_code} ·{" "}
                        {wo.assigned_to
                          ? techMap.get(wo.assigned_to) || "Assigned"
                          : "Unassigned"}
                      </div>
                    </div>
                    <PriorityBadge priority={wo.priority} />
                  </div>
                  <div className="flex items-center justify-between border-t border-[#ECEEE9] pt-2.5">
                    <WorkOrderStatusBadge status={wo.status} />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openWoModal(wo)}
                    >
                      Manage
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>WO Number</TableHead>
                  <TableHead>Machine</TableHead>
                  <TableHead>Task</TableHead>
                  <TableHead>Technician</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Est / Actual</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((wo) => (
                  <TableRow key={wo.id}>
                    <TableCell className="font-mono text-xs font-bold">
                      {wo.work_order_number}
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-semibold">{wo.machines?.machine_code}</div>
                      <div className="text-[11px] text-[#5C6670]">
                        {wo.machines?.name}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <div className="truncate text-xs font-medium">{wo.title}</div>
                      {wo.due_date ? (
                        <div className="text-[11px] text-[#5C6670]">
                          Due {formatDateTime(wo.due_date)}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-xs text-[#424B54]">
                      {wo.assigned_to ? techMap.get(wo.assigned_to) || "Assigned" : "Unassigned"}
                    </TableCell>
                    <TableCell>
                      <PriorityBadge priority={wo.priority} />
                    </TableCell>
                    <TableCell>
                      <WorkOrderStatusBadge status={wo.status} />
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[#424B54]">
                      {formatDuration(wo.estimated_duration_minutes)} /{" "}
                      {formatDuration(wo.actual_duration_minutes)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openWoModal(wo)}
                      >
                        Manage
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      {/* Work Order Execution & Spare Parts Modal */}
      <Dialog
        open={selectedWo !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedWo(null);
        }}
      >
        {selectedWo ? (
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {selectedWo.work_order_number} — {selectedWo.title}
              </DialogTitle>
              <DialogDescription>
                {selectedWo.machines?.machine_code} ({selectedWo.machines?.name})
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5">
              {selectedWo.task_description ? (
                <div className="rounded border border-[#D8DDE2] bg-[#F5F6F4] p-3 text-xs text-[#20272D]">
                  {selectedWo.task_description}
                </div>
              ) : null}

              {/* Status Execution Controls */}
              {(isManager || selectedWo.assigned_to === currentUserId) &&
              selectedWo.status !== "completed" &&
              selectedWo.status !== "cancelled" ? (
                <div className="space-y-3 rounded-md border border-[#D8DDE2] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase text-[#5C6670]">
                      Repair Progress
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {selectedWo.status === "open" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={saving}
                          onClick={() => updateWoStatus(selectedWo, "accepted")}
                        >
                          Accept Job
                        </Button>
                      ) : null}
                      {["open", "accepted"].includes(selectedWo.status) ? (
                        <Button
                          size="sm"
                          variant="accent"
                          disabled={saving}
                          onClick={() => updateWoStatus(selectedWo, "in_progress")}
                        >
                          <Play className="h-3.5 w-3.5" />
                          Start Repair
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2 space-y-1">
                      <Label>Repair Notes</Label>
                      <Textarea
                        value={repairNotes}
                        onChange={(e) => setRepairNotes(e.target.value)}
                        placeholder="Describe repair work completed..."
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Actual Duration (min)</Label>
                      <Input
                        type="number"
                        min={1}
                        value={actualMins}
                        onChange={(e) => setActualMins(e.target.value)}
                      />
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="default"
                    className="w-full"
                    disabled={saving}
                    onClick={() =>
                      updateWoStatus(selectedWo, "completed", {
                        repair_notes: repairNotes,
                        actual_duration_minutes: actualMins ? Number(actualMins) : null,
                      })
                    }
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Complete Work Order
                  </Button>
                </div>
              ) : null}

              {/* Spare Parts Logged */}
              <div className="space-y-3 rounded-md border border-[#D8DDE2] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-[#5C6670]">
                  <Wrench className="h-3.5 w-3.5 text-[#F28B35]" />
                  Spare Parts Used ({selectedWoParts.length})
                </div>

                {selectedWoParts.length === 0 ? (
                  <p className="text-xs text-[#5C6670]">
                    No spare parts recorded on this work order yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#ECEEE9] text-xs">
                    {selectedWoParts.map((p) => (
                      <div
                        key={p.id}
                        className="flex items-center justify-between py-2"
                      >
                        <div>
                          <span className="font-medium text-[#171A1D]">
                            {p.part_name}
                          </span>
                          {p.part_number ? (
                            <span className="ml-2 font-mono text-[#5C6670]">
                              #{p.part_number}
                            </span>
                          ) : null}
                        </div>
                        <div className="font-mono text-[#20272D]">
                          {p.quantity} × {formatCurrency(p.unit_cost, currency)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {(isManager || role === "technician") ? (
                  <form
                    onSubmit={handleAddPart}
                    className="grid gap-2 border-t border-[#ECEEE9] pt-3 sm:grid-cols-12"
                  >
                    <Input
                      className="sm:col-span-5"
                      placeholder="Part name (e.g. SKF Bearing)"
                      value={partName}
                      onChange={(e) => setPartName(e.target.value)}
                      required
                    />
                    <Input
                      className="sm:col-span-3"
                      placeholder="SKU / Part #"
                      value={partNumber}
                      onChange={(e) => setPartNumber(e.target.value)}
                    />
                    <Input
                      className="sm:col-span-2"
                      type="number"
                      step="0.5"
                      min="0.1"
                      placeholder="Qty"
                      value={partQty}
                      onChange={(e) => setPartQty(e.target.value)}
                      required
                    />
                    <Input
                      className="sm:col-span-2"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Cost"
                      value={partCost}
                      onChange={(e) => setPartCost(e.target.value)}
                    />
                    <Button
                      type="submit"
                      size="sm"
                      variant="secondary"
                      className="sm:col-span-12"
                      disabled={saving}
                    >
                      <PackagePlus className="h-3.5 w-3.5" />
                      Log Spare Part
                    </Button>
                  </form>
                ) : null}
              </div>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}
