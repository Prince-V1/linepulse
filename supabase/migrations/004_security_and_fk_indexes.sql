-- LinePulse Migration 004: Revoke direct RPC execute on trigger functions & add remaining FK covering indexes

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_incident_lifecycle() from public, anon, authenticated;
revoke execute on function public.handle_schedule_initial_task() from public, anon, authenticated;

create index if not exists incident_activity_actor_idx on public.incident_activity (actor_id);
create index if not exists machine_assignments_assigned_by_idx on public.machine_assignments (assigned_by);
create index if not exists machines_created_by_idx on public.machines (created_by);
create index if not exists maintenance_schedules_created_by_idx on public.maintenance_schedules (created_by);
create index if not exists maintenance_tasks_completed_by_idx on public.maintenance_tasks (completed_by);
create index if not exists org_invitations_dept_idx on public.organization_invitations (department_id);
create index if not exists org_invitations_invited_by_idx on public.organization_invitations (invited_by);
create index if not exists org_members_dept_idx on public.organization_members (department_id);
create index if not exists work_order_parts_added_by_idx on public.work_order_parts (added_by);
create index if not exists work_orders_created_by_idx on public.work_orders (created_by);
create index if not exists work_orders_maint_task_idx on public.work_orders (maintenance_task_id);
