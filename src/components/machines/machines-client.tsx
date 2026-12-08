"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Cpu, Plus, QrCode, Search } from "lucide-react";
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
import { MachineStatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/layout/empty-state";
import { AssetBlueprintIllustration } from "@/components/illustrations/factory-vectors";
import type { Department, Machine } from "@/types/database";

interface MachinesClientProps {
  initialMachines: Machine[];
  departments: Department[];
  canManage: boolean;
  initialSearch?: string;
}

export function MachinesClient({
  initialMachines,
  departments,
  canManage,
  initialSearch = "",
}: MachinesClientProps) {
  const router = useRouter();
  const [machines, setMachines] = useState<Machine[]>(initialMachines);
  useEffect(() => {
    setMachines(initialMachines);
  }, [initialMachines]);
  const [search, setSearch] = useState(initialSearch);
  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);
  const [statusFilter, setStatusFilter] = useState("active");
  const [deptFilter, setDeptFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "code" | "status">("name");
  const [openCreate, setOpenCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    machine_code: "",
    category: "CNC Machining",
    manufacturer: "",
    model_number: "",
    serial_number: "",
    installation_date: "",
    factory_location: "",
    department_id: departments[0]?.id ?? "",
    operational_status: "operational",
    maintenance_interval_days: "30",
    operating_hours_per_day: "16",
    description: "",
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return machines
      .filter((m) => {
        if (statusFilter === "active" && m.operational_status === "archived") {
          return false;
        }
        if (
          statusFilter !== "all" &&
          statusFilter !== "active" &&
          m.operational_status !== statusFilter
        ) {
          return false;
        }
        if (deptFilter !== "all" && m.department_id !== deptFilter) {
          return false;
        }
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          m.machine_code.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.factory_location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "code") return a.machine_code.localeCompare(b.machine_code);
        if (sortBy === "status")
          return a.operational_status.localeCompare(b.operational_status);
        return a.name.localeCompare(b.name);
      });
  }, [machines, search, statusFilter, deptFilter, sortBy]);

  async function handleCreateMachine(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/machines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          maintenance_interval_days: Number(form.maintenance_interval_days),
          operating_hours_per_day: Number(form.operating_hours_per_day),
          department_id: form.department_id || null,
          installation_date: form.installation_date || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to register machine");
        return;
      }

      setMachines((prev) => [json.machine, ...prev]);
      setOpenCreate(false);
      setForm({
        name: "",
        machine_code: "",
        category: "CNC Machining",
        manufacturer: "",
        model_number: "",
        serial_number: "",
        installation_date: "",
        factory_location: "",
        department_id: departments[0]?.id ?? "",
        operational_status: "operational",
        maintenance_interval_days: "30",
        operating_hours_per_day: "16",
        description: "",
      });
      toast.success(`Registered ${json.machine.machine_code} with QR token`);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[#7B8591]" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, code, location..."
                className="pl-8"
              />
            </div>

            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-40"
              aria-label="Filter by status"
            >
              <option value="active">Active Assets</option>
              <option value="all">All (incl. Archived)</option>
              <option value="operational">Operational</option>
              <option value="under_maintenance">Under Maintenance</option>
              <option value="down">Down</option>
              <option value="archived">Archived</option>
            </Select>

            <Select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-44"
              aria-label="Filter by department"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>

            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "name" | "code" | "status")}
              className="w-36"
              aria-label="Sort machines"
            >
              <option value="name">Sort: Name</option>
              <option value="code">Sort: Code</option>
              <option value="status">Sort: Status</option>
            </Select>
          </div>

          {canManage ? (
            <Dialog open={openCreate} onOpenChange={setOpenCreate}>
              <DialogTrigger asChild>
                <Button variant="accent">
                  <Plus className="h-4 w-4" />
                  Register Machine
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Register Industrial Machine</DialogTitle>
                  <DialogDescription>
                    Generates a unique machine QR token automatically upon creation.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleCreateMachine} className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="m-name">Machine Name *</Label>
                      <Input
                        id="m-name"
                        placeholder="Haas VF-4 CNC Mill"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-code">Unique Machine Code *</Label>
                      <Input
                        id="m-code"
                        placeholder="CNC-104"
                        value={form.machine_code}
                        onChange={(e) =>
                          setForm({ ...form, machine_code: e.target.value.toUpperCase() })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-cat">Category *</Label>
                      <Select
                        id="m-cat"
                        value={form.category}
                        onChange={(e) => setForm({ ...form, category: e.target.value })}
                      >
                        <option value="CNC Machining">CNC Machining</option>
                        <option value="Hydraulic Press">Hydraulic Press</option>
                        <option value="Injection Molding">Injection Molding</option>
                        <option value="Packaging Line">Packaging Line</option>
                        <option value="Air Compressor">Air Compressor</option>
                        <option value="Robotic Welding">Robotic Welding</option>
                        <option value="Conveyor System">Conveyor System</option>
                        <option value="Other Equipment">Other Equipment</option>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-dept">Department</Label>
                      <Select
                        id="m-dept"
                        value={form.department_id}
                        onChange={(e) =>
                          setForm({ ...form, department_id: e.target.value })
                        }
                      >
                        <option value="">Unassigned</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.code})
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-loc">Factory Location *</Label>
                      <Input
                        id="m-loc"
                        placeholder="Bay 2 · Cell B"
                        value={form.factory_location}
                        onChange={(e) =>
                          setForm({ ...form, factory_location: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-status">Initial Status</Label>
                      <Select
                        id="m-status"
                        value={form.operational_status}
                        onChange={(e) =>
                          setForm({ ...form, operational_status: e.target.value })
                        }
                      >
                        <option value="operational">Operational</option>
                        <option value="under_maintenance">Under Maintenance</option>
                        <option value="down">Down</option>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-mfg">Manufacturer</Label>
                      <Input
                        id="m-mfg"
                        placeholder="Haas Automation"
                        value={form.manufacturer}
                        onChange={(e) =>
                          setForm({ ...form, manufacturer: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-model">Model Number</Label>
                      <Input
                        id="m-model"
                        placeholder="VF-4SS"
                        value={form.model_number}
                        onChange={(e) =>
                          setForm({ ...form, model_number: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-serial">Serial Number</Label>
                      <Input
                        id="m-serial"
                        placeholder="SN-882410"
                        value={form.serial_number}
                        onChange={(e) =>
                          setForm({ ...form, serial_number: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-install">Installation Date</Label>
                      <Input
                        id="m-install"
                        type="date"
                        value={form.installation_date}
                        onChange={(e) =>
                          setForm({ ...form, installation_date: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-interval">PM Interval (Days)</Label>
                      <Input
                        id="m-interval"
                        type="number"
                        min={1}
                        max={3650}
                        value={form.maintenance_interval_days}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            maintenance_interval_days: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="m-hours">Operating Hours / Day</Label>
                      <Input
                        id="m-hours"
                        type="number"
                        step="0.5"
                        min={0.5}
                        max={24}
                        value={form.operating_hours_per_day}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            operating_hours_per_day: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="m-desc">Description & Notes</Label>
                    <Textarea
                      id="m-desc"
                      placeholder="Primary spindle specs, safety lockout notes..."
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                    />
                  </div>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setOpenCreate(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" variant="accent" disabled={submitting}>
                      {submitting ? "Saving..." : "Register Machine"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          ) : null}
        </CardContent>
      </Card>

      {/* Results */}
      {filtered.length === 0 ? (
        <EmptyState
          illustration={<AssetBlueprintIllustration />}
          title="No machines match your filters"
          description="Try clearing the search query or register a new factory machine."
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid gap-3 md:hidden">
            {filtered.map((m) => (
              <Card key={m.id}>
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/machines/${m.id}`}
                        className="font-mono text-xs font-bold text-[#20272D] hover:underline"
                      >
                        {m.machine_code}
                      </Link>
                      <div className="text-sm font-semibold text-[#171A1D]">
                        {m.name}
                      </div>
                      <div className="text-xs text-[#5C6670]">
                        {m.category} · {m.factory_location || "Shop Floor"}
                      </div>
                    </div>
                    <MachineStatusBadge status={m.operational_status} />
                  </div>
                  <div className="flex items-center justify-between border-t border-[#ECEEE9] pt-2.5 text-xs">
                    <span className="text-[#5C6670]">
                      {m.departments?.name || "Unassigned"} · PM {m.maintenance_interval_days}d
                    </span>
                    <div className="flex gap-1.5">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/machine/${m.qr_token}`}>
                          <QrCode className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                      <Button asChild size="sm" variant="secondary">
                        <Link href={`/machines/${m.id}`}>Details</Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop Table */}
          <Card className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Machine</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>PM Interval</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-mono text-xs font-bold text-[#20272D]">
                      <Link href={`/machines/${m.id}`} className="hover:underline">
                        {m.machine_code}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/machines/${m.id}`}
                        className="font-medium text-[#171A1D] hover:underline"
                      >
                        {m.name}
                      </Link>
                      <div className="text-[11px] text-[#5C6670]">
                        {m.category}
                        {m.manufacturer ? ` · ${m.manufacturer}` : ""}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-[#424B54]">
                      {m.departments?.name || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-[#424B54]">
                      {m.factory_location || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-[#424B54]">
                      Every {m.maintenance_interval_days}d
                    </TableCell>
                    <TableCell>
                      <MachineStatusBadge status={m.operational_status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/machine/${m.qr_token}`} title="Open QR Asset View">
                            <QrCode className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">QR View</span>
                          </Link>
                        </Button>
                        <Button asChild size="sm" variant="secondary">
                          <Link href={`/machines/${m.id}`}>Details</Link>
                        </Button>
                      </div>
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
