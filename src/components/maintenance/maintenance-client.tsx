"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  CheckSquare,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MaintenanceStatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/layout/empty-state";
import { PreventiveScheduleIllustration } from "@/components/illustrations/factory-vectors";
import { formatDateTime, formatDuration } from "@/lib/utils";
import type {
  Machine,
  MaintenanceChecklistItem,
  MaintenanceSchedule,
  MaintenanceTask,
  UserRole,
} from "@/types/database";

interface TechOption {
  user_id: string;
  full_name: string;
  email: string;
}

type EnrichedTask = MaintenanceTask & {
  machines?: { id: string; name: string; machine_code: string } | null;
  maintenance_schedules?: { title: string; estimated_duration_minutes: number } | null;
};

type EnrichedSchedule = MaintenanceSchedule & {
  machines?: { id: string; name: string; machine_code: string } | null;
};

interface MaintenanceClientProps {
  initialSchedules: EnrichedSchedule[];
  initialTasks: EnrichedTask[];
  checklists: MaintenanceChecklistItem[];
  machines: Machine[];
  technicians: TechOption[];
  role: UserRole;
}

export function MaintenanceClient({
  initialSchedules,
  initialTasks,
  checklists,
  machines,
  technicians,
  role,
}: MaintenanceClientProps) {
  const router = useRouter();
  const isManager = role === "owner" || role === "supervisor";
  const canComplete = isManager || role === "technician";
  const activeMachines = useMemo(
    () => machines.filter((m) => m.operational_status !== "archived"),
    [machines]
  );

  const [tab, setTab] = useState<"tasks" | "schedules">("tasks");
  const [statusFilter, setStatusFilter] = useState("pending");
  const [tasks, setTasks] = useState<EnrichedTask[]>(initialTasks);
  const [schedules, setSchedules] = useState<EnrichedSchedule[]>(initialSchedules);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);

  useEffect(() => {
    setSchedules(initialSchedules);
  }, [initialSchedules]);

  // Create schedule dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [machineId, setMachineId] = useState(activeMachines[0]?.id ?? "");
  const [assignedTo, setAssignedTo] = useState(technicians[0]?.user_id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState<MaintenanceSchedule["frequency"]>("monthly");
  const [intervalDays, setIntervalDays] = useState("30");
  const [estDuration, setEstDuration] = useState("60");
  const [nextDueAt, setNextDueAt] = useState("");

  useEffect(() => {
    const d = new Date(Date.now() + 86400_000);
    setNextDueAt(d.toISOString().slice(0, 16));
  }, []);
  const [checklistSteps, setChecklistSteps] = useState<string[]>([
    "Inspect lubrication levels & seals",
    "Verify emergency stop & interlock sensors",
    "Check spindle/motor operating temperature",
  ]);
  const [newStep, setNewStep] = useState("");

  // Complete PM task dialog
  const [activeTask, setActiveTask] = useState<EnrichedTask | null>(null);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [actualMinutes, setActualMinutes] = useState("45");
  const [completionNotes, setCompletionNotes] = useState("");

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter === "pending") {
        return ["overdue", "due", "in_progress", "scheduled"].includes(t.status);
      }
      if (statusFilter !== "all") {
        return t.status === statusFilter;
      }
      return true;
    });
  }, [tasks, statusFilter]);

  function handleFrequencyChange(freq: MaintenanceSchedule["frequency"]) {
    setFrequency(freq);
    if (freq === "daily") setIntervalDays("1");
    if (freq === "weekly") setIntervalDays("7");
    if (freq === "monthly") setIntervalDays("30");
  }

  async function handleSyncRecurrence() {
    setSyncing(true);
    try {
      const res = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync" }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Sync failed");
        return;
      }
      toast.success(
        `Schedule sync complete (${json.generatedCount ?? 0} new tasks queued)`
      );
      router.refresh();
    } finally {
      setSyncing(false);
    }
  }

  async function handleCreateSchedule(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          machine_id: machineId,
          assigned_to: assignedTo || null,
          title,
          description,
          frequency,
          interval_days: Number(intervalDays),
          estimated_duration_minutes: Number(estDuration),
          next_due_at: nextDueAt,
          checklist_items: checklistSteps.map((s) => ({
            step_title: s,
            instructions: "",
            is_required: true,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to create schedule");
        return;
      }
      toast.success("Preventive maintenance schedule created");
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  function openTaskExecution(task: EnrichedTask) {
    setActiveTask(task);
    const scheduleItems = checklists.filter(
      (c) => c.schedule_id === task.schedule_id
    );
    const initialMap: Record<string, boolean> = {};
    for (const item of scheduleItems) {
      const prev = task.checklist_results?.find((r) => r.item_id === item.id);
      initialMap[item.id] = prev ? prev.checked : false;
    }
    setCheckedItems(initialMap);
    setActualMinutes(
      String(
        task.actual_duration_minutes ??
          task.maintenance_schedules?.estimated_duration_minutes ??
          45
      )
    );
    setCompletionNotes(task.completion_notes || "");
  }

  async function handleCompleteTask(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTask) return;
    const scheduleItems = checklists.filter(
      (c) => c.schedule_id === activeTask.schedule_id
    );
    const missingRequired = scheduleItems.some(
      (item) => item.is_required && !checkedItems[item.id]
    );
    if (missingRequired) {
      toast.error("Complete all required checklist steps before closing task.");
      return;
    }

    setSaving(true);
    try {
      const results = scheduleItems.map((item) => ({
        item_id: item.id,
        step_title: item.step_title,
        checked: Boolean(checkedItems[item.id]),
      }));
      const res = await fetch(`/api/maintenance/tasks/${activeTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "completed",
          actual_duration_minutes: Number(actualMinutes) || 0,
          completion_notes: completionNotes,
          checklist_results: results,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to complete PM task");
        return;
      }
      setTasks((prev) =>
        prev.map((t) =>
          t.id === activeTask.id ? { ...t, ...json.task } : t
        )
      );
      setActiveTask(null);
      toast.success(`Completed ${activeTask.task_code}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const activeChecklist = activeTask
    ? checklists.filter((c) => c.schedule_id === activeTask.schedule_id)
    : [];

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-[#D8DDE2] bg-[#F5F6F4] p-0.5">
              <button
                type="button"
                onClick={() => setTab("tasks")}
                className={`rounded px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === "tasks"
                    ? "bg-[#20272D] text-white"
                    : "text-[#5C6670] hover:text-[#171A1D]"
                }`}
              >
                PM Task Queue ({tasks.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("schedules")}
                className={`rounded px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === "schedules"
                    ? "bg-[#20272D] text-white"
                    : "text-[#5C6670] hover:text-[#171A1D]"
                }`}
              >
                Recurring Schedules ({schedules.length})
              </button>
            </div>

            {tab === "tasks" ? (
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-40"
              >
                <option value="pending">Due & Upcoming</option>
                <option value="overdue">Overdue Only</option>
                <option value="completed">Completed</option>
                <option value="all">All Tasks</option>
              </Select>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSyncRecurrence}
              disabled={syncing}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              Sync Recurrence
            </Button>

            {isManager ? (
              <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogTrigger asChild>
                  <Button variant="accent" size="sm">
                    <Plus className="h-3.5 w-3.5" />
                    New PM Schedule
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Create Preventive Maintenance Schedule</DialogTitle>
                    <DialogDescription>
                      Tasks are automatically generated and tracked by the database recurrence engine.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateSchedule} className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>Machine *</Label>
                        <Select
                          value={machineId}
                          onChange={(e) => setMachineId(e.target.value)}
                          required
                        >
                          {activeMachines.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.machine_code} — {m.name}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Assigned Technician</Label>
                        <Select
                          value={assignedTo}
                          onChange={(e) => setAssignedTo(e.target.value)}
                        >
                          <option value="">Unassigned</option>
                          {technicians.map((t) => (
                            <option key={t.user_id} value={t.user_id}>
                              {t.full_name || t.email}
                            </option>
                          ))}
                        </Select>
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label>Schedule Title *</Label>
                        <Input
                          placeholder="Monthly Spindle & Coolant Service"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Frequency</Label>
                        <Select
                          value={frequency}
                          onChange={(e) =>
                            handleFrequencyChange(
                              e.target.value as MaintenanceSchedule["frequency"]
                            )
                          }
                        >
                          <option value="daily">Daily</option>
                          <option value="weekly">Weekly</option>
                          <option value="monthly">Monthly</option>
                          <option value="custom">Custom Interval</option>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Interval (Days)</Label>
                        <Input
                          type="number"
                          min={1}
                          value={intervalDays}
                          onChange={(e) => setIntervalDays(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>First Due Date *</Label>
                        <Input
                          type="datetime-local"
                          value={nextDueAt}
                          onChange={(e) => setNextDueAt(e.target.value)}
                          required
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Est. Duration (min)</Label>
                        <Input
                          type="number"
                          min={5}
                          value={estDuration}
                          onChange={(e) => setEstDuration(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Instructions</Label>
                      <Textarea
                        placeholder="Safety notes and calibration tolerances..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2 rounded-md border border-[#D8DDE2] p-3">
                      <Label>Inspection Checklist Steps</Label>
                      <ul className="space-y-1.5">
                        {checklistSteps.map((step, idx) => (
                          <li
                            key={`${step}-${idx}`}
                            className="flex items-center justify-between rounded bg-[#F5F6F4] px-2.5 py-1.5 text-xs"
                          >
                            <span>
                              {idx + 1}. {step}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setChecklistSteps((prev) =>
                                  prev.filter((_, i) => i !== idx)
                                )
                              }
                              className="text-[#D84D4D] hover:opacity-80"
                              aria-label="Remove step"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Add inspection step..."
                          value={newStep}
                          onChange={(e) => setNewStep(e.target.value)}
                        />
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => {
                            if (newStep.trim().length < 2) return;
                            setChecklistSteps((prev) => [...prev, newStep.trim()]);
                            setNewStep("");
                          }}
                        >
                          Add Step
                        </Button>
                      </div>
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
                        Create Schedule
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {tab === "tasks" ? (
        filteredTasks.length === 0 ? (
          <EmptyState
            illustration={<PreventiveScheduleIllustration />}
            title="No preventive maintenance tasks in this filter"
            description="Create a recurring maintenance schedule or click Sync Recurrence."
          />
        ) : (
          <>
            <div className="grid gap-3 md:hidden">
              {filteredTasks.map((t) => (
                <Card key={t.id}>
                  <CardContent className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-[#20272D]">
                          {t.task_code} · {t.machines?.machine_code}
                        </div>
                        <div className="text-sm font-semibold text-[#171A1D]">
                          {t.maintenance_schedules?.title || "Scheduled Inspection"}
                        </div>
                        <div className="text-xs text-[#5C6670]">
                          Due {formatDateTime(t.due_at)}
                        </div>
                      </div>
                      <MaintenanceStatusBadge status={t.status} />
                    </div>
                    <div className="flex items-center justify-end border-t border-[#ECEEE9] pt-2.5">
                      {canComplete && t.status !== "completed" ? (
                        <Button
                          size="sm"
                          variant="accent"
                          onClick={() => openTaskExecution(t)}
                        >
                          <CheckSquare className="h-3.5 w-3.5" />
                          Execute
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openTaskExecution(t)}
                        >
                          View
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task ID</TableHead>
                    <TableHead>Machine</TableHead>
                    <TableHead>Maintenance Plan</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTasks.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-mono text-xs font-bold">
                        {t.task_code}
                      </TableCell>
                      <TableCell className="text-xs">
                        <div className="font-semibold">{t.machines?.machine_code}</div>
                        <div className="text-[11px] text-[#5C6670]">
                          {t.machines?.name}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        {t.maintenance_schedules?.title || "Scheduled Inspection"}
                      </TableCell>
                      <TableCell className="text-xs text-[#424B54]">
                        {formatDateTime(t.due_at)}
                      </TableCell>
                      <TableCell>
                        <MaintenanceStatusBadge status={t.status} />
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {formatDuration(t.actual_duration_minutes)}
                      </TableCell>
                      <TableCell className="text-right">
                        {canComplete && t.status !== "completed" ? (
                          <Button
                            size="sm"
                            variant="accent"
                            onClick={() => openTaskExecution(t)}
                          >
                            <CheckSquare className="h-3.5 w-3.5" />
                            Execute
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openTaskExecution(t)}
                          >
                            View
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </>
        )
      ) : schedules.length === 0 ? (
        <EmptyState
          illustration={<PreventiveScheduleIllustration />}
          title="No recurring schedules configured"
          description="Create a daily, weekly, monthly, or custom preventive maintenance plan."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {schedules.map((s) => {
            const stepCount = checklists.filter((c) => c.schedule_id === s.id).length;
            return (
              <Card key={s.id}>
                <CardHeader>
                  <CardTitle className="text-sm">{s.title}</CardTitle>
                  <CardDescription>
                    {s.machines?.machine_code} · {s.machines?.name}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#5C6670]">Recurrence</span>
                    <span className="font-semibold capitalize">
                      {s.frequency} (every {s.interval_days}d)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C6670]">Next Run</span>
                    <span className="font-medium">{formatDateTime(s.next_due_at)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C6670]">Checklist Steps</span>
                    <span className="font-medium">{stepCount} items</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* PM Task Execution Modal */}
      <Dialog
        open={activeTask !== null}
        onOpenChange={(open) => {
          if (!open) setActiveTask(null);
        }}
      >
        {activeTask ? (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {activeTask.task_code} —{" "}
                {activeTask.maintenance_schedules?.title || "PM Inspection"}
              </DialogTitle>
              <DialogDescription>
                {activeTask.machines?.machine_code} · Due{" "}
                {formatDateTime(activeTask.due_at)}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleCompleteTask} className="space-y-4">
              {activeChecklist.length > 0 ? (
                <div className="space-y-2">
                  <Label>Inspection Checklist</Label>
                  <div className="space-y-2 rounded-md border border-[#D8DDE2] p-3">
                    {activeChecklist.map((item) => (
                      <label
                        key={item.id}
                        className="flex items-start gap-2.5 text-xs text-[#171A1D] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          disabled={activeTask.status === "completed"}
                          checked={Boolean(checkedItems[item.id])}
                          onChange={(e) =>
                            setCheckedItems((prev) => ({
                              ...prev,
                              [item.id]: e.target.checked,
                            }))
                          }
                        />
                        <span>
                          {item.step_title}
                          {item.is_required ? (
                            <span className="ml-1 text-[#D84D4D]">*</span>
                          ) : null}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Actual Duration (min)</Label>
                  <Input
                    type="number"
                    min={1}
                    disabled={activeTask.status === "completed"}
                    value={actualMinutes}
                    onChange={(e) => setActualMinutes(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2 space-y-1.5">
                  <Label>Completion Notes</Label>
                  <Textarea
                    disabled={activeTask.status === "completed"}
                    placeholder="Record measurements, belt tension, filter replacement..."
                    value={completionNotes}
                    onChange={(e) => setCompletionNotes(e.target.value)}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveTask(null)}
                >
                  Close
                </Button>
                {activeTask.status !== "completed" && canComplete ? (
                  <Button type="submit" variant="accent" disabled={saving}>
                    {saving ? "Completing..." : "Mark Inspection Complete"}
                  </Button>
                ) : null}
              </DialogFooter>
            </form>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  );
}
