"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, CheckCircle2, ClipboardPlus, Lock, RotateCcw, Send } from "lucide-react";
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
import { formatDateTime } from "@/lib/utils";
import type { Incident, IncidentActivity, UserRole } from "@/types/database";

interface TechnicianOption {
  user_id: string;
  full_name: string;
  email: string;
}

interface IncidentDetailClientProps {
  incident: Incident;
  activities: Array<IncidentActivity & { signedPhotoUrl?: string | null }>;
  technicians: TechnicianOption[];
  role: UserRole;
  currentUserId: string;
  faultPhotoUrl: string | null;
}

const LIFECYCLE_STEPS = [
  "reported",
  "acknowledged",
  "assigned",
  "in_progress",
  "resolved",
  "closed",
] as const;

export function IncidentDetailClient({
  incident,
  activities,
  technicians,
  role,
  currentUserId,
  faultPhotoUrl,
}: IncidentDetailClientProps) {
  const router = useRouter();
  const isManager = role === "owner" || role === "supervisor";
  const isAssignedTech =
    role === "technician" && incident.assigned_to === currentUserId;
  const canEditRepair = isManager || isAssignedTech;

  const [priority, setPriority] = useState(incident.priority);
  const [assignedTo, setAssignedTo] = useState(incident.assigned_to || "");
  const [status, setStatus] = useState(incident.status);
  const [diagnosisNotes, setDiagnosisNotes] = useState(incident.diagnosis_notes || "");
  const [resolutionNotes, setResolutionNotes] = useState(incident.resolution_notes || "");
  const [note, setNote] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [activityPhotoPath, setActivityPhotoPath] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState("");
  const [woOpen, setWoOpen] = useState(false);
  const [woTitle, setWoTitle] = useState(`Repair: ${incident.title}`);
  const [woDue, setWoDue] = useState("");
  const [woEst, setWoEst] = useState("90");

  useEffect(() => {
    setPriority(incident.priority);
    setAssignedTo(incident.assigned_to || "");
    setStatus(incident.status);
    setDiagnosisNotes(incident.diagnosis_notes || "");
    setResolutionNotes(incident.resolution_notes || "");
  }, [
    incident.priority,
    incident.assigned_to,
    incident.status,
    incident.diagnosis_notes,
    incident.resolution_notes,
  ]);

  async function patchIncident(payload: Record<string, unknown>, successMsg: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/incidents/${incident.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Update failed");
        return;
      }
      toast.success(successMsg);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleSupervisorDispatch(e: React.FormEvent) {
    e.preventDefault();
    await patchIncident(
      {
        priority,
        assigned_to: assignedTo || null,
        status:
          assignedTo && ["reported", "acknowledged"].includes(status)
            ? "assigned"
            : status,
      },
      "Incident triage & assignment updated"
    );
  }

  async function handleRepairUpdate(e: React.FormEvent) {
    e.preventDefault();
    await patchIncident(
      {
        status,
        diagnosis_notes: diagnosisNotes,
        resolution_notes: resolutionNotes,
      },
      "Diagnosis and repair status saved"
    );
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    await patchIncident(
      {
        note: note.trim(),
        is_internal: isInternal,
        photo_path: activityPhotoPath,
      },
      "Activity entry added"
    );
    setNote("");
    setActivityPhotoPath(null);
  }

  async function handlePhotoAttach(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/uploads/photo", { method: "POST", body: fd });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Photo upload failed");
      return;
    }
    setActivityPhotoPath(json.path);
    toast.success("Repair photo attached to update");
  }

  async function handleReopen(e: React.FormEvent) {
    e.preventDefault();
    if (reopenReason.trim().length < 3) {
      toast.error("Provide a reopen reason");
      return;
    }
    await patchIncident(
      {
        status: "assigned",
        reopen_reason: reopenReason.trim(),
        note: `Reopened incident: ${reopenReason.trim()}`,
      },
      "Incident reopened"
    );
    setReopenOpen(false);
    setReopenReason("");
  }

  async function handleCreateWorkOrder(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/work-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          machine_id: incident.machine_id,
          incident_id: incident.id,
          assigned_to: assignedTo || incident.assigned_to || null,
          priority: incident.priority,
          title: woTitle,
          task_description: incident.fault_description,
          due_date: woDue || null,
          estimated_duration_minutes: Number(woEst) || 60,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to create work order");
        return;
      }
      toast.success(`Work Order ${json.workOrder.work_order_number} created`);
      setWoOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const currentStepIdx = LIFECYCLE_STEPS.indexOf(incident.status);

  return (
    <div className="space-y-6">
      {/* Lifecycle Progress Stepper */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
            {LIFECYCLE_STEPS.map((step, idx) => {
              const reached = idx <= currentStepIdx;
              const isCurrent = step === incident.status;
              return (
                <div
                  key={step}
                  className={`rounded border px-3 py-2 text-center text-xs font-semibold capitalize ${
                    isCurrent
                      ? "border-[#F28B35] bg-[#F28B35]/15 text-[#9B4D0D]"
                      : reached
                        ? "border-[#23845B]/30 bg-[#23845B]/10 text-[#196344]"
                        : "border-[#D8DDE2] bg-[#F5F6F4] text-[#7B8591]"
                  }`}
                >
                  {step.replace("_", " ")}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Fault Details & Activity Timeline */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Fault Report</CardTitle>
              <CardDescription>
                Reported {formatDateTime(incident.downtime_started_at)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="whitespace-pre-wrap text-sm text-[#171A1D]">
                {incident.fault_description}
              </p>

              {faultPhotoUrl ? (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase text-[#5C6670]">
                    Fault Photograph
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={faultPhotoUrl}
                    alt="Machine fault photograph"
                    className="max-h-72 rounded-md border border-[#D8DDE2] object-contain bg-[#F5F6F4]"
                  />
                </div>
              ) : null}

              {incident.reopen_reason ? (
                <div className="rounded-md border border-[#D69B32]/40 bg-[#D69B32]/10 p-3 text-xs text-[#8A6112]">
                  <strong>Reopen Reason:</strong> {incident.reopen_reason}
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* Activity History */}
          <Card>
            <CardHeader>
              <CardTitle>Timestamped Activity Log</CardTitle>
              <CardDescription>
                Immutable chronological audit of triage, diagnosis, and notes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {activities.map((act) => (
                  <div
                    key={act.id}
                    className={`rounded-md border p-3 text-xs ${
                      act.is_internal
                        ? "border-[#D69B32]/40 bg-[#D69B32]/5"
                        : "border-[#ECEEE9] bg-[#F8F9F8]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#171A1D]">
                        {act.profiles?.full_name || act.profiles?.email || "System"}
                        {act.is_internal ? (
                          <span className="ml-2 inline-flex items-center gap-1 rounded bg-[#D69B32]/20 px-1.5 py-0.5 text-[10px] font-semibold text-[#8A6112]">
                            <Lock className="h-2.5 w-2.5" />
                            Internal Note
                          </span>
                        ) : null}
                      </span>
                      <span className="text-[11px] text-[#5C6670]">
                        {formatDateTime(act.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[#20272D]">{act.note}</p>
                    {act.signedPhotoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={act.signedPhotoUrl}
                        alt="Activity attachment"
                        className="mt-2 max-h-48 rounded border border-[#D8DDE2]"
                      />
                    ) : null}
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddNote} className="space-y-3 border-t border-[#D8DDE2] pt-4">
                <Label htmlFor="act-note">Add Update / Note</Label>
                <Textarea
                  id="act-note"
                  placeholder="Write observation, diagnostic step, or status note..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-3">
                    {role !== "operator" ? (
                      <label className="flex items-center gap-1.5 text-xs text-[#424B54]">
                        <input
                          type="checkbox"
                          checked={isInternal}
                          onChange={(e) => setIsInternal(e.target.checked)}
                        />
                        Internal note (hidden from operators)
                      </label>
                    ) : null}

                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#20272D] hover:text-[#F28B35]">
                      <Camera className="h-3.5 w-3.5" />
                      <span>
                        {activityPhotoPath ? "Photo attached" : "Attach photo"}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={handlePhotoAttach}
                      />
                    </label>
                  </div>
                  <Button type="submit" size="sm" disabled={saving || !note.trim()}>
                    <Send className="h-3.5 w-3.5" />
                    Post Update
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right: Supervisor Triage & Technician Repair Controls */}
        <div className="space-y-6 lg:col-span-5">
          {isManager ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Supervisor Triage & Dispatch</CardTitle>
                  <CardDescription>Assign technician, priority, or work order</CardDescription>
                </div>

                <Dialog open={woOpen} onOpenChange={setWoOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline">
                      <ClipboardPlus className="h-3.5 w-3.5" />
                      Create WO
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create Work Order from {incident.incident_code}</DialogTitle>
                      <DialogDescription>
                        Dispatches a trackable repair order with parts and duration logging.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateWorkOrder} className="space-y-3">
                      <div className="space-y-1.5">
                        <Label>Work Order Title</Label>
                        <Input
                          value={woTitle}
                          onChange={(e) => setWoTitle(e.target.value)}
                          required
                        />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label>Due Date</Label>
                          <Input
                            type="datetime-local"
                            value={woDue}
                            onChange={(e) => setWoDue(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Est. Duration (min)</Label>
                          <Input
                            type="number"
                            min={5}
                            value={woEst}
                            onChange={(e) => setWoEst(e.target.value)}
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setWoOpen(false)}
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
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSupervisorDispatch} className="space-y-3">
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

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Priority</Label>
                      <Select
                        value={priority}
                        onChange={(e) =>
                          setPriority(e.target.value as Incident["priority"])
                        }
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="critical">Critical</option>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Workflow Status</Label>
                      <Select
                        value={status}
                        onChange={(e) =>
                          setStatus(e.target.value as Incident["status"])
                        }
                      >
                        {LIFECYCLE_STEPS.map((st) => (
                          <option key={st} value={st}>
                            {st.replace("_", " ")}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <Button type="submit" variant="accent" className="w-full" disabled={saving}>
                    Save Triage & Assignment
                  </Button>
                </form>

                {["resolved", "closed"].includes(incident.status) ? (
                  <div className="mt-4 border-t border-[#ECEEE9] pt-4">
                    <Dialog open={reopenOpen} onOpenChange={setReopenOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" className="w-full">
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reopen Incident
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Reopen {incident.incident_code}</DialogTitle>
                          <DialogDescription>
                            Provide a mandatory reason for reopening this breakdown.
                          </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleReopen} className="space-y-3">
                          <Textarea
                            placeholder="Recurring vibration after restart..."
                            value={reopenReason}
                            onChange={(e) => setReopenReason(e.target.value)}
                            required
                          />
                          <DialogFooter>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => setReopenOpen(false)}
                            >
                              Cancel
                            </Button>
                            <Button type="submit" variant="destructive" disabled={saving}>
                              Reopen Incident
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {canEditRepair ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#23845B]" />
                  Technician Diagnosis & Resolution
                </CardTitle>
                <CardDescription>
                  Accept assignment, log root cause, and resolve breakdown
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isAssignedTech && incident.status === "assigned" ? (
                  <Button
                    type="button"
                    variant="accent"
                    className="mb-4 w-full"
                    disabled={saving}
                    onClick={() =>
                      patchIncident(
                        { status: "in_progress", note: "Technician accepted and started repair." },
                        "Repair started"
                      )
                    }
                  >
                    Accept & Start Repair
                  </Button>
                ) : null}

                <form onSubmit={handleRepairUpdate} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label>Repair Status</Label>
                    <Select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as Incident["status"])
                      }
                    >
                      <option value="assigned">Assigned</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      {isManager ? <option value="closed">Closed</option> : null}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Root Cause / Diagnosis Notes</Label>
                    <Textarea
                      placeholder="Identified worn drive belt and misaligned pulley..."
                      value={diagnosisNotes}
                      onChange={(e) => setDiagnosisNotes(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Resolution & Verification Notes</Label>
                    <Textarea
                      placeholder="Replaced belt, verified vibration within ISO limits..."
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={saving}>
                    Save Repair Details
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
