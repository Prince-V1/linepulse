-- LinePulse Migration 002: Private Helpers, Row Level Security, Storage Policies & Auth Onboarding RPCs

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- Helper: Is authenticated user an active member of p_org_id?
create or replace function private.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = (select auth.uid())
      and om.is_active = true
  );
$$;

-- Helper: Get authenticated user's active role in p_org_id
create or replace function private.get_org_role(p_org_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select om.role
  from public.organization_members om
  where om.organization_id = p_org_id
    and om.user_id = (select auth.uid())
    and om.is_active = true
  limit 1;
$$;

-- Helper: Does authenticated user hold one of p_roles in p_org_id?
create or replace function private.has_org_role(p_org_id uuid, p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members om
    where om.organization_id = p_org_id
      and om.user_id = (select auth.uid())
      and om.is_active = true
      and om.role = any(p_roles)
  );
$$;

revoke execute on function private.is_org_member(uuid) from public, anon;
revoke execute on function private.get_org_role(uuid) from public, anon;
revoke execute on function private.has_org_role(uuid, text[]) from public, anon;
grant execute on function private.is_org_member(uuid) to authenticated;
grant execute on function private.get_org_role(uuid) to authenticated;
grant execute on function private.has_org_role(uuid, text[]) to authenticated;

-- Enable RLS on all public tables
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.departments enable row level security;
alter table public.organization_members enable row level security;
alter table public.organization_invitations enable row level security;
alter table public.machines enable row level security;
alter table public.machine_assignments enable row level security;
alter table public.incidents enable row level security;
alter table public.incident_activity enable row level security;
alter table public.maintenance_schedules enable row level security;
alter table public.maintenance_checklists enable row level security;
alter table public.maintenance_tasks enable row level security;
alter table public.work_orders enable row level security;
alter table public.work_order_parts enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;
alter table public.organization_settings enable row level security;

-- 1. organizations
create policy "orgs_select_member" on public.organizations
  for select to authenticated
  using ((select private.is_org_member(id)));

create policy "orgs_update_owner" on public.organizations
  for update to authenticated
  using ((select private.has_org_role(id, array['owner'])))
  with check ((select private.has_org_role(id, array['owner'])));

-- 2. profiles
create policy "profiles_select_self_or_coworker" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1
      from public.organization_members om_self
      join public.organization_members om_other
        on om_self.organization_id = om_other.organization_id
      where om_self.user_id = (select auth.uid())
        and om_self.is_active = true
        and om_other.user_id = profiles.id
    )
  );

create policy "profiles_update_self" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- 3. departments
create policy "departments_select_member" on public.departments
  for select to authenticated
  using ((select private.is_org_member(organization_id)));

create policy "departments_insert_mgr" on public.departments
  for insert to authenticated
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "departments_update_mgr" on public.departments
  for update to authenticated
  using ((select private.has_org_role(organization_id, array['owner', 'supervisor'])))
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "departments_delete_owner" on public.departments
  for delete to authenticated
  using ((select private.has_org_role(organization_id, array['owner'])));

-- 4. organization_members
create policy "org_members_select_member" on public.organization_members
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_org_member(organization_id))
  );

create policy "org_members_insert_owner" on public.organization_members
  for insert to authenticated
  with check ((select private.has_org_role(organization_id, array['owner'])));

create policy "org_members_update_owner" on public.organization_members
  for update to authenticated
  using ((select private.has_org_role(organization_id, array['owner'])))
  with check ((select private.has_org_role(organization_id, array['owner'])));

create policy "org_members_delete_owner" on public.organization_members
  for delete to authenticated
  using (
    (select private.has_org_role(organization_id, array['owner']))
    and user_id <> (select auth.uid())
  );

-- 5. organization_invitations
create policy "org_invites_select_owner" on public.organization_invitations
  for select to authenticated
  using ((select private.has_org_role(organization_id, array['owner'])));

create policy "org_invites_insert_owner" on public.organization_invitations
  for insert to authenticated
  with check ((select private.has_org_role(organization_id, array['owner'])));

create policy "org_invites_delete_owner" on public.organization_invitations
  for delete to authenticated
  using ((select private.has_org_role(organization_id, array['owner'])));

-- 6. machines
create policy "machines_select_member" on public.machines
  for select to authenticated
  using ((select private.is_org_member(organization_id)));

create policy "machines_insert_mgr" on public.machines
  for insert to authenticated
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "machines_update_mgr" on public.machines
  for update to authenticated
  using ((select private.has_org_role(organization_id, array['owner', 'supervisor'])))
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "machines_delete_owner" on public.machines
  for delete to authenticated
  using ((select private.has_org_role(organization_id, array['owner'])));

-- 7. machine_assignments
create policy "machine_assignments_select_member" on public.machine_assignments
  for select to authenticated
  using ((select private.is_org_member(organization_id)));

create policy "machine_assignments_insert_mgr" on public.machine_assignments
  for insert to authenticated
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "machine_assignments_update_mgr" on public.machine_assignments
  for update to authenticated
  using ((select private.has_org_role(organization_id, array['owner', 'supervisor'])))
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "machine_assignments_delete_mgr" on public.machine_assignments
  for delete to authenticated
  using ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

-- 8. incidents
create policy "incidents_select_member" on public.incidents
  for select to authenticated
  using ((select private.is_org_member(organization_id)));

create policy "incidents_insert_member" on public.incidents
  for insert to authenticated
  with check (
    (select private.is_org_member(organization_id))
    and reported_by = (select auth.uid())
  );

create policy "incidents_update_authorized" on public.incidents
  for update to authenticated
  using (
    (select private.has_org_role(organization_id, array['owner', 'supervisor']))
    or (
      (select private.has_org_role(organization_id, array['technician']))
      and assigned_to = (select auth.uid())
    )
  )
  with check (
    (select private.has_org_role(organization_id, array['owner', 'supervisor']))
    or (
      (select private.has_org_role(organization_id, array['technician']))
      and assigned_to = (select auth.uid())
    )
  );

-- 9. incident_activity
create policy "incident_activity_select_member" on public.incident_activity
  for select to authenticated
  using (
    (select private.is_org_member(organization_id))
    and (
      is_internal = false
      or (select private.has_org_role(organization_id, array['owner', 'supervisor', 'technician']))
    )
  );

create policy "incident_activity_insert_member" on public.incident_activity
  for insert to authenticated
  with check (
    (select private.is_org_member(organization_id))
    and actor_id = (select auth.uid())
    and (
      is_internal = false
      or (select private.has_org_role(organization_id, array['owner', 'supervisor', 'technician']))
    )
  );

-- 10. maintenance_schedules
create policy "maint_schedules_select_member" on public.maintenance_schedules
  for select to authenticated
  using ((select private.is_org_member(organization_id)));

create policy "maint_schedules_insert_mgr" on public.maintenance_schedules
  for insert to authenticated
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "maint_schedules_update_mgr" on public.maintenance_schedules
  for update to authenticated
  using ((select private.has_org_role(organization_id, array['owner', 'supervisor'])))
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "maint_schedules_delete_mgr" on public.maintenance_schedules
  for delete to authenticated
  using ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

-- 11. maintenance_checklists
create policy "maint_checklists_select_member" on public.maintenance_checklists
  for select to authenticated
  using ((select private.is_org_member(organization_id)));

create policy "maint_checklists_insert_mgr" on public.maintenance_checklists
  for insert to authenticated
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "maint_checklists_update_mgr" on public.maintenance_checklists
  for update to authenticated
  using ((select private.has_org_role(organization_id, array['owner', 'supervisor'])))
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "maint_checklists_delete_mgr" on public.maintenance_checklists
  for delete to authenticated
  using ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

-- 12. maintenance_tasks
create policy "maint_tasks_select_member" on public.maintenance_tasks
  for select to authenticated
  using ((select private.is_org_member(organization_id)));

create policy "maint_tasks_insert_mgr" on public.maintenance_tasks
  for insert to authenticated
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "maint_tasks_update_authorized" on public.maintenance_tasks
  for update to authenticated
  using (
    (select private.has_org_role(organization_id, array['owner', 'supervisor']))
    or (
      (select private.has_org_role(organization_id, array['technician']))
      and (assigned_to = (select auth.uid()) or assigned_to is null)
    )
  )
  with check (
    (select private.has_org_role(organization_id, array['owner', 'supervisor']))
    or (
      (select private.has_org_role(organization_id, array['technician']))
      and (assigned_to = (select auth.uid()) or assigned_to is null)
    )
  );

create policy "maint_tasks_delete_mgr" on public.maintenance_tasks
  for delete to authenticated
  using ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

-- 13. work_orders
create policy "work_orders_select_member" on public.work_orders
  for select to authenticated
  using ((select private.is_org_member(organization_id)));

create policy "work_orders_insert_mgr" on public.work_orders
  for insert to authenticated
  with check ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "work_orders_update_authorized" on public.work_orders
  for update to authenticated
  using (
    (select private.has_org_role(organization_id, array['owner', 'supervisor']))
    or (
      (select private.has_org_role(organization_id, array['technician']))
      and assigned_to = (select auth.uid())
    )
  )
  with check (
    (select private.has_org_role(organization_id, array['owner', 'supervisor']))
    or (
      (select private.has_org_role(organization_id, array['technician']))
      and assigned_to = (select auth.uid())
    )
  );

create policy "work_orders_delete_owner" on public.work_orders
  for delete to authenticated
  using ((select private.has_org_role(organization_id, array['owner'])));

-- 14. work_order_parts
create policy "wo_parts_select_member" on public.work_order_parts
  for select to authenticated
  using ((select private.is_org_member(organization_id)));

create policy "wo_parts_insert_tech" on public.work_order_parts
  for insert to authenticated
  with check (
    (select private.has_org_role(organization_id, array['owner', 'supervisor', 'technician']))
    and added_by = (select auth.uid())
  );

create policy "wo_parts_delete_authorized" on public.work_order_parts
  for delete to authenticated
  using (
    (select private.has_org_role(organization_id, array['owner', 'supervisor']))
    or added_by = (select auth.uid())
  );

-- 15. notifications
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and (select private.is_org_member(organization_id))
  );

create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "notifications_insert_org" on public.notifications
  for insert to authenticated
  with check ((select private.is_org_member(organization_id)));

-- 16. audit_logs (append-only)
create policy "audit_logs_select_mgr" on public.audit_logs
  for select to authenticated
  using ((select private.has_org_role(organization_id, array['owner', 'supervisor'])));

create policy "audit_logs_insert_member" on public.audit_logs
  for insert to authenticated
  with check (
    (select private.is_org_member(organization_id))
    and (actor_id = (select auth.uid()) or actor_id is null)
  );

-- 17. organization_settings
create policy "org_settings_select_member" on public.organization_settings
  for select to authenticated
  using ((select private.is_org_member(organization_id)));

create policy "org_settings_update_owner" on public.organization_settings
  for update to authenticated
  using ((select private.has_org_role(organization_id, array['owner'])))
  with check ((select private.has_org_role(organization_id, array['owner'])));

-- Controlled Workspace Registration RPC (creates org + owner membership + default settings)
create or replace function public.create_organization_workspace(
  p_org_name text,
  p_industry text default 'Discrete Manufacturing',
  p_full_name text default null,
  p_job_title text default 'Factory Owner'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_org_id uuid;
  v_base_slug text;
  v_slug text;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if exists (select 1 from public.organization_members where user_id = v_user_id and is_active = true) then
    raise exception 'User already belongs to an active organization';
  end if;

  if char_length(trim(coalesce(p_org_name, ''))) < 2 then
    raise exception 'Organization name must be at least 2 characters';
  end if;

  v_base_slug := regexp_replace(lower(trim(p_org_name)), '[^a-z0-9]+', '-', 'g');
  v_base_slug := trim(both '-' from v_base_slug);
  if char_length(v_base_slug) < 2 then
    v_base_slug := 'factory';
  end if;
  v_slug := v_base_slug || '-' || substr(encode(extensions.gen_random_bytes(3), 'hex'), 1, 6);

  if p_full_name is not null and char_length(trim(p_full_name)) > 0 then
    update public.profiles
    set full_name = trim(p_full_name),
        job_title = coalesce(nullif(trim(p_job_title), ''), job_title)
    where id = v_user_id;
  end if;

  insert into public.organizations (name, slug, industry)
  values (trim(p_org_name), v_slug, coalesce(nullif(trim(p_industry), ''), 'Discrete Manufacturing'))
  returning id into v_org_id;

  insert into public.organization_settings (organization_id)
  values (v_org_id);

  insert into public.departments (organization_id, name, code, description)
  values
    (v_org_id, 'Production Line A', 'PROD-A', 'Primary machining and assembly operations'),
    (v_org_id, 'Maintenance & Utilities', 'MAINT', 'Preventive and corrective maintenance team');

  insert into public.organization_members (organization_id, user_id, role, employee_code)
  values (v_org_id, v_user_id, 'owner', 'EMP-001');

  insert into public.audit_logs (organization_id, actor_id, action, entity_type, entity_id, metadata)
  values (v_org_id, v_user_id, 'organization.created', 'organization', v_org_id, jsonb_build_object('name', trim(p_org_name)));

  return v_org_id;
end;
$$;

-- Controlled Invitation Acceptance RPC (binds user to invited org & fixed role)
create or replace function public.accept_organization_invitation(p_invite_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_user_email text;
  v_invite record;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select email into v_user_email from public.profiles where id = v_user_id;

  select * into v_invite
  from public.organization_invitations
  where invite_token = p_invite_token
    and accepted_at is null
    and expires_at > now()
  limit 1;

  if v_invite is null then
    raise exception 'Invalid or expired invitation token';
  end if;

  if lower(trim(v_invite.email)) <> lower(trim(coalesce(v_user_email, ''))) then
    raise exception 'Invitation email does not match authenticated account';
  end if;

  insert into public.organization_members (organization_id, user_id, role, department_id, employee_code)
  values (v_invite.organization_id, v_user_id, v_invite.role, v_invite.department_id, v_invite.employee_code)
  on conflict (organization_id, user_id) do update
    set role = excluded.role,
        department_id = excluded.department_id,
        is_active = true;

  update public.organization_invitations
  set accepted_at = now()
  where id = v_invite.id;

  insert into public.audit_logs (organization_id, actor_id, action, entity_type, entity_id, metadata)
  values (v_invite.organization_id, v_user_id, 'member.invitation_accepted', 'organization_member', v_user_id, jsonb_build_object('role', v_invite.role));

  return v_invite.organization_id;
end;
$$;

revoke execute on function public.create_organization_workspace(text, text, text, text) from public, anon;
revoke execute on function public.accept_organization_invitation(text) from public, anon;
grant execute on function public.create_organization_workspace(text, text, text, text) to authenticated;
grant execute on function public.accept_organization_invitation(text) to authenticated;

-- Storage Bucket for Fault & Repair Photos (private, 5MB limit, JPEG/PNG/WEBP only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fault-photos',
  'fault-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Storage RLS (upsert requires SELECT + INSERT + UPDATE)
create policy "fault_photos_select_org" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'fault-photos'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (select private.is_org_member(((storage.foldername(name))[1])::uuid))
  );

create policy "fault_photos_insert_org" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'fault-photos'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (select private.is_org_member(((storage.foldername(name))[1])::uuid))
  );

create policy "fault_photos_update_org" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'fault-photos'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (select private.is_org_member(((storage.foldername(name))[1])::uuid))
  )
  with check (
    bucket_id = 'fault-photos'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (select private.is_org_member(((storage.foldername(name))[1])::uuid))
  );

create policy "fault_photos_delete_mgr" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'fault-photos'
    and (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    and (
      owner = (select auth.uid())
      or (select private.has_org_role(((storage.foldername(name))[1])::uuid, array['owner', 'supervisor']))
    )
  );
