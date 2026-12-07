export type UserRole = "owner" | "supervisor" | "operator" | "technician";

export type MachineStatus =
  | "operational"
  | "under_maintenance"
  | "down"
  | "archived";

export type ProblemCategory =
  | "electrical"
  | "mechanical"
  | "hydraulic"
  | "software"
  | "temperature"
  | "other";

export type PriorityLevel = "low" | "medium" | "high" | "critical";

export type IncidentStatus =
  | "reported"
  | "acknowledged"
  | "assigned"
  | "in_progress"
  | "resolved"
  | "closed";

export type WorkOrderStatus =
  | "open"
  | "accepted"
  | "in_progress"
  | "completed"
  | "cancelled";

export type MaintenanceFrequency = "daily" | "weekly" | "monthly" | "custom";

export type MaintenanceTaskStatus =
  | "scheduled"
  | "due"
  | "in_progress"
  | "completed"
  | "overdue"
  | "skipped";

export interface Organization {
  id: string;
  name: string;
  slug: string;
  industry: string;
  timezone: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  job_title: string | null;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: string;
  organization_id: string;
  name: string;
  code: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrganizationMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: UserRole;
  department_id: string | null;
  employee_code: string | null;
  shift: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  profiles?: Profile | null;
  departments?: Department | null;
}

export interface OrganizationSettings {
  id: string;
  organization_id: string;
  hourly_downtime_loss_rate: number;
  currency_code: string;
  default_maintenance_interval_days: number;
  critical_alert_auto_notify: boolean;
  allow_operator_qr_report: boolean;
  email_notifications_enabled: boolean;
  whatsapp_notifications_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Machine {
  id: string;
  organization_id: string;
  department_id: string | null;
  name: string;
  machine_code: string;
  category: string;
  manufacturer: string;
  model_number: string;
  serial_number: string;
  installation_date: string | null;
  factory_location: string;
  operational_status: MachineStatus;
  maintenance_interval_days: number;
  operating_hours_per_day: number;
  description: string;
  qr_token: string;
  archived_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  departments?: Department | null;
}

export interface Incident {
  id: string;
  organization_id: string;
  incident_code: string;
  machine_id: string;
  reported_by: string;
  assigned_to: string | null;
  problem_category: ProblemCategory;
  priority: PriorityLevel;
  status: IncidentStatus;
  title: string;
  fault_description: string;
  fault_photo_path: string | null;
  diagnosis_notes: string | null;
  resolution_notes: string | null;
  reopen_reason: string | null;
  downtime_started_at: string;
  acknowledged_at: string | null;
  assigned_at: string | null;
  started_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  downtime_minutes: number | null;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
  machines?: Machine | null;
}

export interface IncidentActivity {
  id: string;
  organization_id: string;
  incident_id: string;
  actor_id: string | null;
  action_type: string;
  from_status: string | null;
  to_status: string | null;
  note: string;
  is_internal: boolean;
  photo_path: string | null;
  created_at: string;
  profiles?: Pick<Profile, "id" | "full_name" | "email" | "job_title"> | null;
}

export interface WorkOrder {
  id: string;
  organization_id: string;
  work_order_number: string;
  incident_id: string | null;
  maintenance_task_id: string | null;
  machine_id: string;
  assigned_to: string | null;
  created_by: string | null;
  priority: PriorityLevel;
  status: WorkOrderStatus;
  title: string;
  task_description: string;
  due_date: string | null;
  estimated_duration_minutes: number;
  actual_duration_minutes: number | null;
  repair_notes: string;
  completion_photo_path: string | null;
  accepted_at: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  machines?: Pick<Machine, "id" | "name" | "machine_code" | "factory_location"> | null;
}

export interface WorkOrderPart {
  id: string;
  organization_id: string;
  work_order_id: string;
  part_name: string;
  part_number: string;
  quantity: number;
  unit_cost: number;
  notes: string;
  added_by: string | null;
  created_at: string;
}

export interface MaintenanceSchedule {
  id: string;
  organization_id: string;
  machine_id: string;
  assigned_to: string | null;
  title: string;
  description: string;
  frequency: MaintenanceFrequency;
  interval_days: number;
  estimated_duration_minutes: number;
  next_due_at: string;
  last_generated_at: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  machines?: Pick<Machine, "id" | "name" | "machine_code" | "factory_location"> | null;
}

export interface MaintenanceChecklistItem {
  id: string;
  organization_id: string;
  schedule_id: string;
  item_order: number;
  step_title: string;
  instructions: string;
  is_required: boolean;
  created_at: string;
}

export interface MaintenanceTask {
  id: string;
  organization_id: string;
  schedule_id: string;
  machine_id: string;
  assigned_to: string | null;
  task_code: string;
  status: MaintenanceTaskStatus;
  due_at: string;
  completed_at: string | null;
  completed_by: string | null;
  actual_duration_minutes: number | null;
  checklist_results: Array<{
    item_id: string;
    step_title: string;
    checked: boolean;
    note?: string;
  }>;
  completion_notes: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  organization_id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  entity_type: string | null;
  entity_id: string | null;
  action_url: string | null;
  channel: "in_app" | "email" | "whatsapp";
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  organization_id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}
