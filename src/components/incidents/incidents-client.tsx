"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Plus,
  Search,
  Upload,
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
import { IncidentStatusBadge, PriorityBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/layout/empty-state";
import { ClearOperationsIllustration } from "@/components/illustrations/factory-vectors";
import { formatDateTime, formatDuration } from "@/lib/utils";
import type { Incident, Machine } from "@/types/database";

interface IncidentsClientProps {
  initialIncidents: Incident[];
  machines: Machine[];
  defaultOpenNew?: boolean;
  defaultMachineId?: string;
  initialSearch?: string;
}

export function IncidentsClient({
  initialIncidents,
  machines,
  defaultOpenNew = false,
  defaultMachineId = "",
  initialSearch = "",
}: IncidentsClientProps) {
  const router = useRouter();
  const activeMachines = useMemo(
    () => machines.filter((m) => m.operational_status !== "archived"),
    [machines]
  );

  const [incidents, setIncidents] = useState<Incident[]>(initialIncidents);
  useEffect(() => {
    setIncidents(initialIncidents);
  }, [initialIncidents]);
  const [search, setSearch] = useState(initialSearch);
  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);
  const [statusFilter, setStatusFilter] = useState("open");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [openModal, setOpenModal] = useState(defaultOpenNew);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [machineId, setMachineId] = useState(
    defaultMachineId || activeMachines[0]?.id || ""
  );
  const [category, setCategory] = useState<Incident["problem_category"]>("mechanical");
  const [priority, setPriority] = useState<Incident["priority"]>("high");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string>("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    typeof crypto !== "undefined" ? crypto.randomUUID() : String(Date.now())
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return incidents.filter((inc) => {
      if (
        statusFilter === "open" &&
        ["resolved", "closed"].includes(inc.status)
      ) {
        return false;
      }
      if (
        statusFilter !== "all" &&
        statusFilter !== "open" &&
        inc.status !== statusFilter
      ) {
        return false;
      }
      if (priorityFilter !== "all" && inc.priority !== priorityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        inc.incident_code.toLowerCase().includes(q) ||
        inc.title.toLowerCase().includes(q) ||
        (inc.machines?.name || "").toLowerCase().includes(q) ||
        (inc.machines?.machine_code || "").toLowerCase().includes(q)
      );
    });
  }, [incidents, search, statusFilter, priorityFilter]);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPEG, PNG, or WebP images are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5 MB.");
      return;
    }

    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/uploads/photo", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Photo upload failed");
        return;
      }
      setPhotoPath(json.path);
      setPhotoName(file.name);
      toast.success("Fault photograph attached");
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          machine_id: machineId,
          problem_category: category,
          priority,
          title,
          fault_description: description,
          fault_photo_path: photoPath,
          idempotency_key: idempotencyKey,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to report breakdown");
        return;
      }

      setIncidents((prev) => [json.incident, ...prev]);
      setOpenModal(false);
      setTitle("");
      setDescription("");
      setPhotoPath(null);
      setPhotoName("");
      setIdempotencyKey(
        typeof crypto !== "undefined" ? crypto.randomUUID() : String(Date.now())
      );
      toast.success(
        `Breakdown ${json.incident.incident_code} logged. Supervisors notified.`
      );
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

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
                placeholder="Search INC code, machine, summary..."
                className="pl-8"
              />
            </div>

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40"
              aria-label="Filter incident status"
            >
              <option value="open">Open Breakdowns</option>
              <option value="all">All Incidents</option>
              <option value="reported">Reported</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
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
          </div>

          <Dialog open={openModal} onOpenChange={setOpenModal}>
            <DialogTrigger asChild>
              <Button variant="accent" size="lg" className="h-10">
                <Plus className="h-4 w-4" />
                Report Breakdown
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#F28B35]" />
                  Report Machine Breakdown
                </DialogTitle>
                <DialogDescription>
                  Updates machine status immediately and dispatches alerts to plant supervisors.
                </DialogDescription>
              </DialogHeader>

              {activeMachines.length === 0 ? (
                <div className="rounded border border-[#D8DDE2] bg-[#F5F6F4] p-4 text-xs text-[#5C6670]">
                  Register at least one active machine before reporting a breakdown.
                </div>
              ) : (
                <form onSubmit={handleReportSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="inc-machine">Affected Machine *</Label>
                    <Select
                      id="inc-machine"
                      value={machineId}
                      onChange={(e) => setMachineId(e.target.value)}
                      required
                    >
                      {activeMachines.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.machine_code} — {m.name} ({m.factory_location})
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="inc-cat">Problem Category *</Label>
                      <Select
                        id="inc-cat"
                        value={category}
                        onChange={(e) =>
                          setCategory(e.target.value as Incident["problem_category"])
                        }
                      >
                        <option value="mechanical">Mechanical</option>
                        <option value="electrical">Electrical</option>
                        <option value="hydraulic">Hydraulic</option>
                        <option value="software">Software / PLC</option>
                        <option value="temperature">Temperature / Thermal</option>
                        <option value="other">Other</option>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="inc-prio">Priority *</Label>
                      <Select
                        id="inc-prio"
                        value={priority}
                        onChange={(e) =>
                          setPriority(e.target.value as Incident["priority"])
                        }
                      >
                        <option value="low">Low — Minor anomaly</option>
                        <option value="medium">Medium — Degraded output</option>
                        <option value="high">High — Line impact</option>
                        <option value="critical">Critical — Full stoppage / Safety</option>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="inc-title">Fault Summary *</Label>
                    <Input
                      id="inc-title"
                      placeholder="Spindle vibration alarm & E-stop trip"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="inc-desc">Detailed Description *</Label>
                    <Textarea
                      id="inc-desc"
                      placeholder="Describe symptoms, error codes on HMI, abnormal noise or pressure readings..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="inc-photo">Fault Photograph (Optional · Max 5MB)</Label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label
                        htmlFor="inc-photo"
                        className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#D8DDE2] bg-[#F5F6F4] px-3 py-2 text-xs font-medium text-[#20272D] hover:bg-[#E8ECEF]"
                      >
                        {uploadingPhoto ? (
                          <Upload className="h-3.5 w-3.5 animate-pulse" />
                        ) : (
                          <Camera className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {uploadingPhoto ? "Uploading..." : "Attach Photo"}
                        </span>
                      </label>
                      <input
                        id="inc-photo"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={handlePhotoUpload}
                      />
                      {photoName ? (
                        <span className="inline-flex items-center gap-1 text-xs text-[#23845B]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {photoName}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setOpenModal(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="accent"
                      size="lg"
                      disabled={submitting || uploadingPhoto}
                    >
                      {submitting ? "Submitting..." : "Submit Breakdown Report"}
                    </Button>
                  </DialogFooter>
                </form>
              )}
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          illustration={<ClearOperationsIllustration />}
          title="No incidents in this view"
          description="All clear, or adjust your status and priority filters."
        />
      ) : (
        <>
          <div className="grid gap-3 md:hidden">
            {filtered.map((inc) => (
              <Card key={inc.id}>
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/incidents/${inc.id}`}
                        className="font-mono text-xs font-bold text-[#20272D] hover:underline"
                      >
                        {inc.incident_code}
                      </Link>
                      <div className="text-sm font-semibold text-[#171A1D]">
                        {inc.title}
                      </div>
                      <div className="text-xs text-[#5C6670]">
                        {inc.machines?.machine_code} · {inc.problem_category}
                      </div>
                    </div>
                    <PriorityBadge priority={inc.priority} />
                  </div>
                  <div className="flex items-center justify-between border-t border-[#ECEEE9] pt-2.5">
                    <IncidentStatusBadge status={inc.status} />
                    <Button asChild size="sm" variant="secondary">
                      <Link href={`/incidents/${inc.id}`}>Open</Link>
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
                  <TableHead>Incident ID</TableHead>
                  <TableHead>Machine</TableHead>
                  <TableHead>Fault Summary</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Downtime</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((inc) => (
                  <TableRow key={inc.id}>
                    <TableCell className="font-mono text-xs font-bold">
                      <Link href={`/incidents/${inc.id}`} className="hover:underline">
                        {inc.incident_code}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-semibold text-[#171A1D]">
                        {inc.machines?.machine_code}
                      </div>
                      <div className="text-[11px] text-[#5C6670]">
                        {inc.machines?.name}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <Link
                        href={`/incidents/${inc.id}`}
                        className="block truncate text-xs font-medium text-[#171A1D] hover:underline"
                      >
                        {inc.title}
                      </Link>
                      <div className="text-[11px] text-[#5C6670]">
                        {formatDateTime(inc.downtime_started_at)}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs capitalize text-[#424B54]">
                      {inc.problem_category}
                    </TableCell>
                    <TableCell>
                      <PriorityBadge priority={inc.priority} />
                    </TableCell>
                    <TableCell>
                      <IncidentStatusBadge status={inc.status} />
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      {inc.downtime_minutes ? formatDuration(inc.downtime_minutes) : "Active"}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild size="sm" variant="secondary">
                        <Link href={`/incidents/${inc.id}`}>Open</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
    </div>
  );
}
