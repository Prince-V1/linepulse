import { Badge } from "@/components/ui/badge";

const MACHINE_STATUS_MAP: Record<
  string,
  { label: string; variant: "success" | "warning" | "error" | "secondary" }
> = {
  operational: { label: "Operational", variant: "success" },
  under_maintenance: { label: "Under Maintenance", variant: "warning" },
  down: { label: "Down", variant: "error" },
  archived: { label: "Archived", variant: "secondary" },
};

const INCIDENT_STATUS_MAP: Record<
  string,
  { label: string; variant: "error" | "warning" | "accent" | "default" | "success" | "secondary" }
> = {
  reported: { label: "Reported", variant: "error" },
  acknowledged: { label: "Acknowledged", variant: "warning" },
  assigned: { label: "Assigned", variant: "accent" },
  in_progress: { label: "In Progress", variant: "default" },
  resolved: { label: "Resolved", variant: "success" },
  closed: { label: "Closed", variant: "secondary" },
};

const PRIORITY_MAP: Record<
  string,
  { label: string; variant: "secondary" | "warning" | "accent" | "error" }
> = {
  low: { label: "Low", variant: "secondary" },
  medium: { label: "Medium", variant: "warning" },
  high: { label: "High", variant: "accent" },
  critical: { label: "Critical", variant: "error" },
};

const WO_STATUS_MAP: Record<
  string,
  { label: string; variant: "secondary" | "accent" | "warning" | "success" | "error" }
> = {
  open: { label: "Open", variant: "accent" },
  accepted: { label: "Accepted", variant: "warning" },
  in_progress: { label: "In Progress", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "secondary" },
};

const PM_STATUS_MAP: Record<
  string,
  { label: string; variant: "secondary" | "accent" | "warning" | "success" | "error" }
> = {
  scheduled: { label: "Scheduled", variant: "secondary" },
  due: { label: "Due Soon", variant: "accent" },
  in_progress: { label: "In Progress", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
  overdue: { label: "Overdue", variant: "error" },
  skipped: { label: "Skipped", variant: "secondary" },
};

export function MachineStatusBadge({ status }: { status: string }) {
  const cfg = MACHINE_STATUS_MAP[status] ?? {
    label: status,
    variant: "secondary" as const,
  };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function IncidentStatusBadge({ status }: { status: string }) {
  const cfg = INCIDENT_STATUS_MAP[status] ?? {
    label: status,
    variant: "secondary" as const,
  };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function PriorityBadge({ priority }: { priority: string }) {
  const cfg = PRIORITY_MAP[priority] ?? {
    label: priority,
    variant: "secondary" as const,
  };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function WorkOrderStatusBadge({ status }: { status: string }) {
  const cfg = WO_STATUS_MAP[status] ?? {
    label: status,
    variant: "secondary" as const,
  };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function MaintenanceStatusBadge({ status }: { status: string }) {
  const cfg = PM_STATUS_MAP[status] ?? {
    label: status,
    variant: "secondary" as const,
  };
  return <Badge variant={cfg.variant}>{cfg.label}</Badge>;
}

export function RoleBadge({ role }: { role: string }) {
  const labelMap: Record<string, string> = {
    owner: "Factory Owner",
    supervisor: "Supervisor",
    technician: "Technician",
    operator: "Operator",
  };
  return (
    <Badge variant={role === "owner" ? "accent" : "secondary"}>
      {labelMap[role] ?? role}
    </Badge>
  );
}
