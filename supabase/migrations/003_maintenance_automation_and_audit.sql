-- LinePulse Migration 003: Incident Status Sync, Downtime Calculation & Preventive Maintenance Recurrence Engine

-- 1. Sync machine status, downtime_minutes, and notifications on incident changes
create or replace function public.handle_incident_lifecycle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_machine_name text;
  v_machine_code text;
  v_has_other_open boolean;
begin
  select name, machine_code into v_machine_name, v_machine_code
  from public.machines
  where id = new.machine_id;

  if tg_op = 'INSERT' then
    -- Set machine status to down (unless archived)
    update public.machines
    set operational_status = case
      when operational_status = 'archived' then 'archived'
      when new.priority in ('high', 'critical') or operational_status = 'operational' then 'down'
      else operational_status
    end
    where id = new.machine_id;

    -- Notify all active owners & supervisors in the organization
    insert into public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id, action_url)
    select
      new.organization_id,
      om.user_id,
      case when new.priority = 'critical' then 'critical_failure' else 'breakdown_reported' end,
      case when new.priority = 'critical'
        then 'CRITICAL Breakdown: ' || coalesce(v_machine_code, 'Machine')
        else 'New Breakdown: ' || coalesce(v_machine_code, 'Machine')
      end,
      coalesce(v_machine_name, 'Machine') || ' — ' || new.title,
      'incident',
      new.id,
      '/incidents/' || new.id::text
    from public.organization_members om
    where om.organization_id = new.organization_id
      and om.is_active = true
      and om.role in ('owner', 'supervisor')
      and om.user_id <> new.reported_by;

    return new;
  end if;

  if tg_op = 'UPDATE' then
    -- Compute timestamps and downtime automatically
    if new.status = 'acknowledged' and old.status <> 'acknowledged' and new.acknowledged_at is null then
      new.acknowledged_at = now();
    end if;

    if new.status = 'assigned' and old.status <> 'assigned' and new.assigned_at is null then
      new.assigned_at = now();
    end if;

    if new.status = 'in_progress' and old.status <> 'in_progress' then
      if new.started_at is null then
        new.started_at = now();
      end if;
      update public.machines
      set operational_status = case when operational_status = 'archived' then 'archived' else 'under_maintenance' end
      where id = new.machine_id;
    end if;

    if new.status in ('resolved', 'closed') and old.status not in ('resolved', 'closed') then
      if new.resolved_at is null then
        new.resolved_at = now();
      end if;
      if new.status = 'closed' and new.closed_at is null then
        new.closed_at = now();
      end if;
      if new.downtime_minutes is null then
        new.downtime_minutes = greatest(1, round(extract(epoch from (new.resolved_at - new.downtime_started_at)) / 60.0)::integer);
      end if;

      -- Check if machine has any remaining open incidents
      select exists (
        select 1 from public.incidents
        where machine_id = new.machine_id
          and id <> new.id
          and status not in ('resolved', 'closed')
      ) into v_has_other_open;

      if not v_has_other_open then
        update public.machines
        set operational_status = case when operational_status = 'archived' then 'archived' else 'operational' end
        where id = new.machine_id;
      end if;
    end if;

    -- Handle reopen
    if old.status in ('resolved', 'closed') and new.status not in ('resolved', 'closed') then
      new.resolved_at = null;
      new.closed_at = null;
      new.downtime_minutes = null;
      update public.machines
      set operational_status = case when operational_status = 'archived' then 'archived' else 'down' end
      where id = new.machine_id;
    end if;

    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_incident_lifecycle_insert on public.incidents;
create trigger trg_incident_lifecycle_insert
  after insert on public.incidents
  for each row execute function public.handle_incident_lifecycle();

drop trigger if exists trg_incident_lifecycle_update on public.incidents;
create trigger trg_incident_lifecycle_update
  before update on public.incidents
  for each row execute function public.handle_incident_lifecycle();

-- 2. Preventive Maintenance Recurrence Generator (Database-driven, not frontend-timer-only)
create or replace function public.sync_maintenance_tasks(p_org_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_sched record;
  v_due timestamptz;
  v_created_count integer := 0;
  v_iter integer;
  v_task_status text;
  v_overdue_rec record;
begin
  if p_org_id is null then
    raise exception 'Organization ID is required';
  end if;

  -- When invoked via authenticated API, verify membership
  if v_user_id is not null then
    if not exists (
      select 1 from public.organization_members
      where organization_id = p_org_id
        and user_id = v_user_id
        and is_active = true
    ) then
      raise exception 'Access denied for organization';
    end if;
  end if;

  -- 1) Mark past-due scheduled/due tasks as overdue and notify once
  for v_overdue_rec in
    update public.maintenance_tasks
    set status = 'overdue'
    where organization_id = p_org_id
      and status in ('scheduled', 'due')
      and due_at < now()
    returning id, machine_id, assigned_to, task_code
  loop
    if v_overdue_rec.assigned_to is not null then
      insert into public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id, action_url)
      values (
        p_org_id,
        v_overdue_rec.assigned_to,
        'overdue_maintenance',
        'Overdue Maintenance: ' || v_overdue_rec.task_code,
        'Scheduled preventive maintenance task ' || v_overdue_rec.task_code || ' is past due.',
        'maintenance_task',
        v_overdue_rec.id,
        '/maintenance'
      );
    end if;
  end loop;

  -- 2) Mark tasks due within 24 hours as 'due'
  update public.maintenance_tasks
  set status = 'due'
  where organization_id = p_org_id
    and status = 'scheduled'
    and due_at >= now()
    and due_at <= now() + interval '24 hours';

  -- 3) Generate upcoming tasks for active schedules (look-ahead 14 days)
  for v_sched in
    select *
    from public.maintenance_schedules
    where organization_id = p_org_id
      and is_active = true
      and next_due_at <= now() + interval '14 days'
    for update
  loop
    v_due := v_sched.next_due_at;
    v_iter := 0;

    while v_due <= now() + interval '14 days' and v_iter < 12 loop
      v_task_status := case
        when v_due < now() then 'overdue'
        when v_due <= now() + interval '24 hours' then 'due'
        else 'scheduled'
      end;

      insert into public.maintenance_tasks (
        organization_id,
        schedule_id,
        machine_id,
        assigned_to,
        status,
        due_at
      )
      values (
        v_sched.organization_id,
        v_sched.id,
        v_sched.machine_id,
        v_sched.assigned_to,
        v_task_status,
        v_due
      )
      on conflict (schedule_id, due_at) do nothing;

      if found then
        v_created_count := v_created_count + 1;
      end if;

      v_due := v_due + make_interval(days => v_sched.interval_days);
      v_iter := v_iter + 1;
    end loop;

    update public.maintenance_schedules
    set next_due_at = v_due,
        last_generated_at = now()
    where id = v_sched.id;
  end loop;

  return v_created_count;
end;
$$;

revoke execute on function public.sync_maintenance_tasks(uuid) from public, anon;
grant execute on function public.sync_maintenance_tasks(uuid) to authenticated;

-- Immediately generate the initial upcoming task when a schedule is created
create or replace function public.handle_schedule_initial_task()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  if new.is_active = true and new.next_due_at <= now() + interval '30 days' then
    v_status := case
      when new.next_due_at < now() then 'overdue'
      when new.next_due_at <= now() + interval '24 hours' then 'due'
      else 'scheduled'
    end;

    insert into public.maintenance_tasks (
      organization_id,
      schedule_id,
      machine_id,
      assigned_to,
      status,
      due_at
    )
    values (
      new.organization_id,
      new.id,
      new.machine_id,
      new.assigned_to,
      v_status,
      new.next_due_at
    )
    on conflict (schedule_id, due_at) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_schedule_initial_task on public.maintenance_schedules;
create trigger trg_schedule_initial_task
  after insert on public.maintenance_schedules
  for each row execute function public.handle_schedule_initial_task();
