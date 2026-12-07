import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid work email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  email: z.string().trim().email("Enter a valid work email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  organizationName: z
    .string()
    .trim()
    .min(2, "Factory / organization name is required")
    .max(120)
    .optional()
    .or(z.literal("")),
  industry: z.string().trim().max(80).optional(),
  inviteToken: z.string().trim().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const machineCreateSchema = z.object({
  name: z.string().trim().min(2, "Machine name is required").max(140),
  machine_code: z
    .string()
    .trim()
    .min(2, "Unique machine code is required")
    .max(40)
    .regex(/^[A-Za-z0-9\-_]+$/, "Use letters, numbers, hyphens, or underscores"),
  category: z.string().trim().min(2, "Category is required").max(80),
  manufacturer: z.string().trim().max(100).default(""),
  model_number: z.string().trim().max(100).default(""),
  serial_number: z.string().trim().max(100).default(""),
  installation_date: z.string().trim().optional().nullable(),
  factory_location: z.string().trim().min(2, "Factory location is required").max(140),
  department_id: z.string().uuid().optional().nullable().or(z.literal("")),
  operational_status: z
    .enum(["operational", "under_maintenance", "down", "archived"])
    .default("operational"),
  maintenance_interval_days: z.coerce
    .number()
    .int()
    .min(1, "Minimum 1 day")
    .max(3650, "Maximum 3650 days")
    .default(30),
  operating_hours_per_day: z.coerce.number().min(0.5).max(24).default(16),
  description: z.string().trim().max(1000).default(""),
});

export const machineUpdateSchema = machineCreateSchema.partial();

export const incidentCreateSchema = z.object({
  machine_id: z.string().uuid("Select a valid machine"),
  problem_category: z.enum([
    "electrical",
    "mechanical",
    "hydraulic",
    "software",
    "temperature",
    "other",
  ]),
  priority: z.enum(["low", "medium", "high", "critical"]),
  title: z.string().trim().min(3, "Short summary is required").max(180),
  fault_description: z
    .string()
    .trim()
    .min(5, "Provide a clear description of the fault")
    .max(4000),
  fault_photo_path: z.string().trim().max(500).optional().nullable(),
  downtime_started_at: z.string().optional(),
  idempotency_key: z.string().trim().max(120).optional(),
});

export const incidentUpdateSchema = z.object({
  status: z
    .enum([
      "reported",
      "acknowledged",
      "assigned",
      "in_progress",
      "resolved",
      "closed",
    ])
    .optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  assigned_to: z.string().uuid().nullable().optional(),
  diagnosis_notes: z.string().trim().max(4000).optional().nullable(),
  resolution_notes: z.string().trim().max(4000).optional().nullable(),
  reopen_reason: z.string().trim().max(1000).optional().nullable(),
  note: z.string().trim().max(2000).optional(),
  is_internal: z.boolean().optional(),
  photo_path: z.string().trim().max(500).optional().nullable(),
});

export const workOrderCreateSchema = z.object({
  machine_id: z.string().uuid("Select a valid machine"),
  incident_id: z.string().uuid().optional().nullable().or(z.literal("")),
  maintenance_task_id: z.string().uuid().optional().nullable().or(z.literal("")),
  assigned_to: z.string().uuid().optional().nullable().or(z.literal("")),
  priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  title: z.string().trim().min(3, "Title is required").max(180),
  task_description: z.string().trim().max(4000).default(""),
  due_date: z.string().optional().nullable(),
  estimated_duration_minutes: z.coerce.number().int().min(5).max(10080).default(60),
});

export const workOrderUpdateSchema = z.object({
  status: z
    .enum(["open", "accepted", "in_progress", "completed", "cancelled"])
    .optional(),
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  assigned_to: z.string().uuid().nullable().optional(),
  actual_duration_minutes: z.coerce.number().int().min(0).max(50000).nullable().optional(),
  repair_notes: z.string().trim().max(4000).optional(),
  completion_photo_path: z.string().trim().max(500).nullable().optional(),
});

export const workOrderPartSchema = z.object({
  part_name: z.string().trim().min(2, "Part name is required").max(160),
  part_number: z.string().trim().max(80).default(""),
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
  unit_cost: z.coerce.number().min(0).default(0),
  notes: z.string().trim().max(500).default(""),
});

export const maintenanceScheduleCreateSchema = z.object({
  machine_id: z.string().uuid("Select a valid machine"),
  assigned_to: z.string().uuid().optional().nullable().or(z.literal("")),
  title: z.string().trim().min(3, "Schedule title is required").max(160),
  description: z.string().trim().max(2000).default(""),
  frequency: z.enum(["daily", "weekly", "monthly", "custom"]),
  interval_days: z.coerce.number().int().min(1).max(3650),
  estimated_duration_minutes: z.coerce.number().int().min(5).max(2880).default(60),
  next_due_at: z.string().min(1, "Next due date is required"),
  checklist_items: z
    .array(
      z.object({
        step_title: z.string().trim().min(2).max(200),
        instructions: z.string().trim().max(500).default(""),
        is_required: z.boolean().default(true),
      })
    )
    .default([]),
});

export const maintenanceTaskCompleteSchema = z.object({
  status: z.enum(["in_progress", "completed", "skipped"]),
  actual_duration_minutes: z.coerce.number().int().min(0).max(10080).optional().nullable(),
  completion_notes: z.string().trim().max(4000).default(""),
  checklist_results: z
    .array(
      z.object({
        item_id: z.string(),
        step_title: z.string(),
        checked: z.boolean(),
        note: z.string().optional(),
      })
    )
    .default([]),
});

export const organizationSettingsSchema = z.object({
  hourly_downtime_loss_rate: z.coerce.number().min(0).max(1000000),
  currency_code: z.string().trim().length(3).toUpperCase(),
  default_maintenance_interval_days: z.coerce.number().int().min(1).max(365),
  critical_alert_auto_notify: z.boolean(),
  allow_operator_qr_report: z.boolean(),
  email_notifications_enabled: z.boolean(),
  whatsapp_notifications_enabled: z.boolean(),
});

export const inviteEmployeeSchema = z.object({
  email: z.string().trim().email("Valid email required"),
  full_name: z.string().trim().min(2, "Full name required").max(100),
  role: z.enum(["owner", "supervisor", "operator", "technician"]),
  department_id: z.string().uuid().optional().nullable().or(z.literal("")),
  employee_code: z.string().trim().max(30).optional().default(""),
  password: z.string().min(8).max(128).optional().or(z.literal("")),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2, "Name is required").max(100),
  phone: z.string().trim().max(30).optional().nullable(),
  job_title: z.string().trim().max(100).optional().nullable(),
});
