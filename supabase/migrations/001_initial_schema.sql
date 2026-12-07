-- LinePulse Initial PostgreSQL Schema
-- Migration 001: Core tables, constraints, indexes, and timestamp triggers

create extension if not exists pgcrypto with schema extensions;

-- Shared updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. organizations
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2 and char_length(name) <= 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  industry text not null default 'Discrete Manufacturing',
  timezone text not null default 'UTC',
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_organizations_updated_at
  before update on public.organizations
  for each row execute function public.handle_updated_at();

-- 2. profiles (mirrors auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text,
  avatar_url text,
  job_title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_email_idx on public.profiles (email);

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Auto-create profile when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, 'User'), '@', 1))
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. departments (created before organization_members so member can reference department)
create table public.departments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(trim(name)) >= 2 and char_length(name) <= 100),
  code text not null check (char_length(trim(code)) >= 1 and char_length(code) <= 20),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, name),
  unique (organization_id, code)
);

create index departments_org_id_idx on public.departments (organization_id);

create trigger set_departments_updated_at
  before update on public.departments
  for each row execute function public.handle_updated_at();

-- 3. organization_members
create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'supervisor', 'operator', 'technician')),
  department_id uuid references public.departments(id) on delete set null,
  employee_code text,
  shift text default 'Day Shift',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create index organization_members_org_user_idx on public.organization_members (organization_id, user_id);
create index organization_members_user_id_idx on public.organization_members (user_id);
create index organization_members_org_role_idx on public.organization_members (organization_id, role) where is_active = true;

create trigger set_organization_members_updated_at
  before update on public.organization_members
  for each row execute function public.handle_updated_at();

-- Employee invitations (allows Owner to onboard employees with fixed org + role)
create table public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null check (role in ('owner', 'supervisor', 'operator', 'technician')),
  department_id uuid references public.departments(id) on delete set null,
  employee_code text,
  invite_token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  invited_by uuid references public.profiles(id) on delete set null,
  accepted_at timestamptz,
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now()
);

create index organization_invitations_org_idx on public.organization_invitations (organization_id);
create index organization_invitations_token_idx on public.organization_invitations (invite_token);

-- 5. machines
create table public.machines (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  department_id uuid references public.departments(id) on delete set null,
  name text not null check (char_length(trim(name)) >= 2 and char_length(name) <= 140),
  machine_code text not null check (char_length(trim(machine_code)) >= 2 and char_length(machine_code) <= 40),
  category text not null,
  manufacturer text not null default '',
  model_number text not null default '',
  serial_number text not null default '',
  installation_date date,
  factory_location text not null default '',
  operational_status text not null default 'operational' check (
    operational_status in ('operational', 'under_maintenance', 'down', 'archived')
  ),
  maintenance_interval_days integer not null default 30 check (maintenance_interval_days >= 1 and maintenance_interval_days <= 3650),
  operating_hours_per_day numeric(5,2) not null default 16.0 check (operating_hours_per_day > 0 and operating_hours_per_day <= 24),
  description text default '',
  qr_token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  archived_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, machine_code)
);

create index machines_org_status_idx on public.machines (organization_id, operational_status);
create index machines_dept_idx on public.machines (department_id);
create index machines_qr_token_idx on public.machines (qr_token);

create trigger set_machines_updated_at
  before update on public.machines
  for each row execute function public.handle_updated_at();

-- 6. machine_assignments
create table public.machine_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  machine_id uuid not null references public.machines(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  assignment_type text not null default 'primary_operator' check (
    assignment_type in ('primary_operator', 'backup_operator', 'lead_technician')
  ),
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (machine_id, user_id)
);

create index machine_assignments_org_idx on public.machine_assignments (organization_id);
create index machine_assignments_machine_idx on public.machine_assignments (machine_id);
create index machine_assignments_user_idx on public.machine_assignments (user_id);

-- 7. incidents
create sequence if not exists public.incident_seq start 1001;

create table public.incidents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  incident_code text not null unique default ('INC-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.incident_seq')::text, 4, '0')),
  machine_id uuid not null references public.machines(id) on delete restrict,
  reported_by uuid not null references public.profiles(id) on delete restrict,
  assigned_to uuid references public.profiles(id) on delete set null,
  problem_category text not null check (
    problem_category in ('electrical', 'mechanical', 'hydraulic', 'software', 'temperature', 'other')
  ),
  priority text not null default 'medium' check (
    priority in ('low', 'medium', 'high', 'critical')
  ),
  status text not null default 'reported' check (
    status in ('reported', 'acknowledged', 'assigned', 'in_progress', 'resolved', 'closed')
  ),
  title text not null check (char_length(trim(title)) >= 3 and char_length(title) <= 180),
  fault_description text not null check (char_length(trim(fault_description)) >= 5),
  fault_photo_path text,
  diagnosis_notes text,
  resolution_notes text,
  reopen_reason text,
  downtime_started_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  assigned_at timestamptz,
  started_at timestamptz,
  resolved_at timestamptz,
  closed_at timestamptz,
  downtime_minutes integer,
  idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index incidents_org_status_idx on public.incidents (organization_id, status);
create index incidents_org_created_idx on public.incidents (organization_id, created_at desc);
create index incidents_machine_idx on public.incidents (machine_id);
create index incidents_assigned_to_idx on public.incidents (assigned_to);
create index incidents_reported_by_idx on public.incidents (reported_by);
create unique index incidents_idempotency_idx on public.incidents (organization_id, idempotency_key) where idempotency_key is not null;

create trigger set_incidents_updated_at
  before update on public.incidents
  for each row execute function public.handle_updated_at();

-- 8. incident_activity
create table public.incident_activity (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  incident_id uuid not null references public.incidents(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action_type text not null,
  from_status text,
  to_status text,
  note text not null default '',
  is_internal boolean not null default false,
  photo_path text,
  created_at timestamptz not null default now()
);

create index incident_activity_incident_idx on public.incident_activity (incident_id, created_at asc);
create index incident_activity_org_idx on public.incident_activity (organization_id);

-- 11. maintenance_schedules (before work_orders/maintenance_tasks so FKs resolve cleanly)
create table public.maintenance_schedules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  machine_id uuid not null references public.machines(id) on delete cascade,
  assigned_to uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(trim(title)) >= 3 and char_length(title) <= 160),
  description text default '',
  frequency text not null check (frequency in ('daily', 'weekly', 'monthly', 'custom')),
  interval_days integer not null check (interval_days >= 1 and interval_days <= 3650),
  estimated_duration_minutes integer not null default 60 check (estimated_duration_minutes >= 5 and estimated_duration_minutes <= 2880),
  next_due_at timestamptz not null,
  last_generated_at timestamptz,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index maintenance_schedules_org_active_idx on public.maintenance_schedules (organization_id, is_active, next_due_at);
create index maintenance_schedules_machine_idx on public.maintenance_schedules (machine_id);
create index maintenance_schedules_assigned_idx on public.maintenance_schedules (assigned_to);

create trigger set_maintenance_schedules_updated_at
  before update on public.maintenance_schedules
  for each row execute function public.handle_updated_at();

-- 13. maintenance_checklists
create table public.maintenance_checklists (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  schedule_id uuid not null references public.maintenance_schedules(id) on delete cascade,
  item_order integer not null default 0,
  step_title text not null check (char_length(trim(step_title)) >= 2 and char_length(step_title) <= 200),
  instructions text default '',
  is_required boolean not null default true,
  created_at timestamptz not null default now()
);

create index maintenance_checklists_schedule_idx on public.maintenance_checklists (schedule_id, item_order);
create index maintenance_checklists_org_idx on public.maintenance_checklists (organization_id);

-- 12. maintenance_tasks
create sequence if not exists public.pm_task_seq start 1001;

create table public.maintenance_tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  schedule_id uuid not null references public.maintenance_schedules(id) on delete cascade,
  machine_id uuid not null references public.machines(id) on delete cascade,
  assigned_to uuid references public.profiles(id) on delete set null,
  task_code text not null unique default ('PM-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.pm_task_seq')::text, 4, '0')),
  status text not null default 'scheduled' check (
    status in ('scheduled', 'due', 'in_progress', 'completed', 'overdue', 'skipped')
  ),
  due_at timestamptz not null,
  completed_at timestamptz,
  completed_by uuid references public.profiles(id) on delete set null,
  actual_duration_minutes integer check (actual_duration_minutes is null or actual_duration_minutes >= 0),
  checklist_results jsonb not null default '[]'::jsonb,
  completion_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (schedule_id, due_at)
);

create index maintenance_tasks_org_status_idx on public.maintenance_tasks (organization_id, status, due_at);
create index maintenance_tasks_machine_idx on public.maintenance_tasks (machine_id);
create index maintenance_tasks_assigned_idx on public.maintenance_tasks (assigned_to);

create trigger set_maintenance_tasks_updated_at
  before update on public.maintenance_tasks
  for each row execute function public.handle_updated_at();

-- 9. work_orders
create sequence if not exists public.work_order_seq start 1001;

create table public.work_orders (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  work_order_number text not null unique default ('WO-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.work_order_seq')::text, 4, '0')),
  incident_id uuid references public.incidents(id) on delete set null,
  maintenance_task_id uuid references public.maintenance_tasks(id) on delete set null,
  machine_id uuid not null references public.machines(id) on delete restrict,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'critical')),
  status text not null default 'open' check (status in ('open', 'accepted', 'in_progress', 'completed', 'cancelled')),
  title text not null check (char_length(trim(title)) >= 3 and char_length(title) <= 180),
  task_description text not null default '',
  due_date timestamptz,
  estimated_duration_minutes integer not null default 60 check (estimated_duration_minutes >= 5 and estimated_duration_minutes <= 10080),
  actual_duration_minutes integer check (actual_duration_minutes is null or actual_duration_minutes >= 0),
  repair_notes text default '',
  completion_photo_path text,
  accepted_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index work_orders_org_status_idx on public.work_orders (organization_id, status);
create index work_orders_machine_idx on public.work_orders (machine_id);
create index work_orders_assigned_idx on public.work_orders (assigned_to);
create index work_orders_incident_idx on public.work_orders (incident_id);

create trigger set_work_orders_updated_at
  before update on public.work_orders
  for each row execute function public.handle_updated_at();

-- 10. work_order_parts
create table public.work_order_parts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  work_order_id uuid not null references public.work_orders(id) on delete cascade,
  part_name text not null check (char_length(trim(part_name)) >= 2 and char_length(part_name) <= 160),
  part_number text default '',
  quantity numeric(10,2) not null check (quantity > 0),
  unit_cost numeric(12,2) not null default 0 check (unit_cost >= 0),
  notes text default '',
  added_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index work_order_parts_wo_idx on public.work_order_parts (work_order_id);
create index work_order_parts_org_idx on public.work_order_parts (organization_id);

-- 14. notifications
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  entity_type text,
  entity_id uuid,
  action_url text,
  channel text not null default 'in_app' check (channel in ('in_app', 'email', 'whatsapp')),
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_unread_idx on public.notifications (user_id, is_read, created_at desc);
create index notifications_org_idx on public.notifications (organization_id);

-- 15. audit_logs
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index audit_logs_org_created_idx on public.audit_logs (organization_id, created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id);

-- 16. organization_settings
create table public.organization_settings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id) on delete cascade,
  hourly_downtime_loss_rate numeric(12,2) not null default 450.00 check (hourly_downtime_loss_rate >= 0),
  currency_code text not null default 'USD' check (char_length(currency_code) = 3),
  default_maintenance_interval_days integer not null default 30 check (default_maintenance_interval_days >= 1 and default_maintenance_interval_days <= 365),
  critical_alert_auto_notify boolean not null default true,
  allow_operator_qr_report boolean not null default true,
  email_notifications_enabled boolean not null default false,
  whatsapp_notifications_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_organization_settings_updated_at
  before update on public.organization_settings
  for each row execute function public.handle_updated_at();
