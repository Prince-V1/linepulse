-- LinePulse Demo Environment Seed (Apex Precision Manufacturing)
-- Fictional business and employee identities for evaluation only.

do $$
declare
  v_org_id uuid := 'a0000000-0000-4000-8000-000000000001';
  v_owner_id uuid := 'b0000000-0000-4000-8000-000000000001';
  v_sup_id uuid := 'b0000000-0000-4000-8000-000000000002';
  v_tech1_id uuid := 'b0000000-0000-4000-8000-000000000003';
  v_op_id uuid := 'b0000000-0000-4000-8000-000000000004';
  v_tech2_id uuid := 'b0000000-0000-4000-8000-000000000005';

  v_dept_cnc uuid := 'c0000000-0000-4000-8000-000000000001';
  v_dept_hyd uuid := 'c0000000-0000-4000-8000-000000000002';
  v_dept_pkg uuid := 'c0000000-0000-4000-8000-000000000003';

  v_m1 uuid := 'd0000000-0000-4000-8000-000000000001';
  v_m2 uuid := 'd0000000-0000-4000-8000-000000000002';
  v_m3 uuid := 'd0000000-0000-4000-8000-000000000003';
  v_m4 uuid := 'd0000000-0000-4000-8000-000000000004';
  v_m5 uuid := 'd0000000-0000-4000-8000-000000000005';
  v_m6 uuid := 'd0000000-0000-4000-8000-000000000006';
  v_m7 uuid := 'd0000000-0000-4000-8000-000000000007';
  v_m8 uuid := 'd0000000-0000-4000-8000-000000000008';

  v_inc1 uuid := 'e0000000-0000-4000-8000-000000000001';
  v_inc2 uuid := 'e0000000-0000-4000-8000-000000000002';
  v_inc3 uuid := 'e0000000-0000-4000-8000-000000000003';
  v_inc4 uuid := 'e0000000-0000-4000-8000-000000000004';
  v_inc5 uuid := 'e0000000-0000-4000-8000-000000000005';
  v_inc6 uuid := 'e0000000-0000-4000-8000-000000000006';
  v_inc7 uuid := 'e0000000-0000-4000-8000-000000000007';

  v_wo1 uuid := 'f0000000-0000-4000-8000-000000000001';
  v_wo2 uuid := 'f0000000-0000-4000-8000-000000000002';
  v_wo3 uuid := 'f0000000-0000-4000-8000-000000000003';
  v_wo4 uuid := 'f0000000-0000-4000-8000-000000000004';
  v_wo5 uuid := 'f0000000-0000-4000-8000-000000000005';

  v_sched1 uuid := '11000000-0000-4000-8000-000000000001';
  v_sched2 uuid := '11000000-0000-4000-8000-000000000002';
  v_sched3 uuid := '11000000-0000-4000-8000-000000000003';
  v_sched4 uuid := '11000000-0000-4000-8000-000000000004';

  v_pw text := extensions.crypt('LinePulseDemo!2026', extensions.gen_salt('bf'));
begin
  -- 1. Create Demo Auth Users
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token,
    is_sso_user, is_anonymous
  ) values
  (v_owner_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner.demo@linepulse.app', v_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Marcus Vance"}'::jsonb, now(), now(), '', '', '', '', false, false),
  (v_sup_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'supervisor.demo@linepulse.app', v_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Elena Rostova"}'::jsonb, now(), now(), '', '', '', '', false, false),
  (v_tech1_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'tech.demo@linepulse.app', v_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Devon Brooks"}'::jsonb, now(), now(), '', '', '', '', false, false),
  (v_op_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'operator.demo@linepulse.app', v_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Priya Nair"}'::jsonb, now(), now(), '', '', '', '', false, false),
  (v_tech2_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'tech2.demo@linepulse.app', v_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Carlos Mendez"}'::jsonb, now(), now(), '', '', '', '', false, false)
  on conflict (id) do nothing;

  insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  values
  (v_owner_id, v_owner_id, jsonb_build_object('sub', v_owner_id::text, 'email', 'owner.demo@linepulse.app'), 'email', v_owner_id::text, now(), now(), now()),
  (v_sup_id, v_sup_id, jsonb_build_object('sub', v_sup_id::text, 'email', 'supervisor.demo@linepulse.app'), 'email', v_sup_id::text, now(), now(), now()),
  (v_tech1_id, v_tech1_id, jsonb_build_object('sub', v_tech1_id::text, 'email', 'tech.demo@linepulse.app'), 'email', v_tech1_id::text, now(), now(), now()),
  (v_op_id, v_op_id, jsonb_build_object('sub', v_op_id::text, 'email', 'operator.demo@linepulse.app'), 'email', v_op_id::text, now(), now(), now()),
  (v_tech2_id, v_tech2_id, jsonb_build_object('sub', v_tech2_id::text, 'email', 'tech2.demo@linepulse.app'), 'email', v_tech2_id::text, now(), now(), now())
  on conflict do nothing;

  -- Update profiles job titles
  update public.profiles set job_title = 'Plant Director' where id = v_owner_id;
  update public.profiles set job_title = 'Production Supervisor' where id = v_sup_id;
  update public.profiles set job_title = 'Lead Maintenance Technician' where id = v_tech1_id;
  update public.profiles set job_title = 'Senior Machine Operator' where id = v_op_id;
  update public.profiles set job_title = 'Electro-Mechanical Technician' where id = v_tech2_id;

  -- 2. Demo Organization & Settings
  insert into public.organizations (id, name, slug, industry, timezone, is_demo)
  values (v_org_id, 'Apex Precision Manufacturing (Demo)', 'apex-precision-demo', 'Automotive & Tier-1', 'UTC', true)
  on conflict (id) do nothing;

  insert into public.organization_settings (organization_id, hourly_downtime_loss_rate, currency_code, default_maintenance_interval_days)
  values (v_org_id, 520.00, 'USD', 30)
  on conflict (organization_id) do nothing;

  -- 3. Departments
  insert into public.departments (id, organization_id, name, code, description) values
  (v_dept_cnc, v_org_id, 'CNC Machining Bay', 'CNC-BAY', 'High-precision milling and turning cells'),
  (v_dept_hyd, v_org_id, 'Hydraulic & Stamping', 'HYD-STMP', 'Heavy forming presses and power packs'),
  (v_dept_pkg, v_org_id, 'Packaging & Utilities', 'PKG-UTIL', 'End-of-line packaging and plant air')
  on conflict (id) do nothing;

  -- 4. Organization Members
  insert into public.organization_members (organization_id, user_id, role, department_id, employee_code, shift) values
  (v_org_id, v_owner_id, 'owner', v_dept_cnc, 'EMP-001', 'Day Shift'),
  (v_org_id, v_sup_id, 'supervisor', v_dept_cnc, 'EMP-002', 'Day Shift'),
  (v_org_id, v_tech1_id, 'technician', v_dept_hyd, 'EMP-003', 'Day Shift'),
  (v_org_id, v_op_id, 'operator', v_dept_cnc, 'EMP-004', 'Day Shift'),
  (v_org_id, v_tech2_id, 'technician', v_dept_pkg, 'EMP-005', 'Swing Shift')
  on conflict (organization_id, user_id) do nothing;

  -- 5. Machines (8 industrial assets)
  insert into public.machines (id, organization_id, department_id, name, machine_code, category, manufacturer, model_number, serial_number, installation_date, factory_location, operational_status, maintenance_interval_days, operating_hours_per_day, description, created_by) values
  (v_m1, v_org_id, v_dept_cnc, 'Haas VF-4SS 5-Axis Mill', 'CNC-101', 'CNC Machining', 'Haas Automation', 'VF-4SS', 'SN-HAAS-99101', '2023-04-15', 'Bay 1 · Cell A', 'operational', 30, 18.0, 'High-speed vertical machining center for aluminum housings.', v_owner_id),
  (v_m2, v_org_id, v_dept_cnc, 'DMG Mori NLX-2500 Lathe', 'CNC-102', 'CNC Machining', 'DMG Mori', 'NLX-2500SY', 'SN-DMG-44102', '2022-09-20', 'Bay 1 · Cell B', 'down', 15, 16.0, 'Twin-spindle CNC turning center.', v_owner_id),
  (v_m3, v_org_id, v_dept_hyd, 'Schuler 250T Hydraulic Press', 'HYD-201', 'Hydraulic Press', 'Schuler', 'SHP-250', 'SN-SCH-77201', '2021-11-05', 'Bay 2 · Press Line 1', 'under_maintenance', 30, 16.0, '250-ton deep-draw hydraulic forming press.', v_owner_id),
  (v_m4, v_org_id, v_dept_hyd, 'Bosch Rexroth Power Unit', 'HYD-202', 'Hydraulic Press', 'Bosch Rexroth', 'ABPAC-160', 'SN-BRX-12202', '2022-02-12', 'Bay 2 · Mezzanine', 'operational', 30, 20.0, 'Central hydraulic pressure manifold for Press Line 1.', v_owner_id),
  (v_m5, v_org_id, v_dept_hyd, 'Engel Victory 180 Molder', 'INJ-301', 'Injection Molding', 'Engel', 'Victory 180', 'SN-ENG-33301', '2024-01-18', 'Bay 2 · Cell C', 'operational', 30, 20.0, 'Tie-bar-less precision polymer injection machine.', v_owner_id),
  (v_m6, v_org_id, v_dept_pkg, 'Krones Automatic Case Packer', 'PKG-401', 'Packaging Line', 'Krones', 'Variopac Pro', 'SN-KRN-88401', '2023-06-11', 'Bay 3 · Line End', 'down', 14, 16.0, 'Automated carton erecting and shrink-wrap unit.', v_owner_id),
  (v_m7, v_org_id, v_dept_cnc, 'Fanuc ArcMate Robotic Welder', 'WLD-501', 'Robotic Welding', 'Fanuc', 'ArcMate 100iD', 'SN-FNC-55501', '2024-05-03', 'Bay 1 · Weld Cell', 'operational', 30, 16.0, '6-axis MIG robotic welding cell.', v_owner_id),
  (v_m8, v_org_id, v_dept_pkg, 'Atlas Copco GA55 Compressor', 'CMP-601', 'Air Compressor', 'Atlas Copco', 'GA55 VSD+', 'SN-ATC-66601', '2021-03-22', 'Utility Room East', 'operational', 60, 24.0, 'Variable speed drive rotary screw plant air compressor.', v_owner_id)
  on conflict (id) do nothing;

  -- Machine Assignments
  insert into public.machine_assignments (organization_id, machine_id, user_id, assignment_type, assigned_by) values
  (v_org_id, v_m1, v_op_id, 'primary_operator', v_sup_id),
  (v_org_id, v_m2, v_op_id, 'primary_operator', v_sup_id),
  (v_org_id, v_m2, v_tech1_id, 'lead_technician', v_sup_id),
  (v_org_id, v_m3, v_tech1_id, 'lead_technician', v_sup_id),
  (v_org_id, v_m6, v_tech2_id, 'lead_technician', v_sup_id)
  on conflict (machine_id, user_id) do nothing;

  -- 6. Incidents (across past 21 days + active faults)
  insert into public.incidents (id, organization_id, incident_code, machine_id, reported_by, assigned_to, problem_category, priority, status, title, fault_description, diagnosis_notes, resolution_notes, downtime_started_at, acknowledged_at, assigned_at, started_at, resolved_at, closed_at, downtime_minutes) values
  (v_inc1, v_org_id, 'INC-2026-0901', v_m2, v_op_id, v_tech1_id, 'mechanical', 'high', 'closed', 'Main spindle chuck clamping pressure slip', 'Part slipped during rough turning pass; chuck pressure dropped below 22 bar.', 'Worn rotary union seal inside spindle drawtube.', 'Replaced rotary union seal and verified clamping force at 28 bar.', now() - interval '18 days', now() - interval '17 days 23 hours', now() - interval '17 days 22 hours', now() - interval '17 days 21 hours', now() - interval '17 days 19 hours', now() - interval '17 days 18 hours', 210),
  (v_inc2, v_org_id, 'INC-2026-0902', v_m8, v_op_id, v_tech2_id, 'electrical', 'medium', 'closed', 'VSD inverter cabinet over-current trip', 'Compressor halted with alarm code F042 on main drive.', 'Loose phase B terminal lug inside drive contactor.', 'Torqued terminal lugs to spec and tested under 100% load.', now() - interval '12 days', now() - interval '11 days 23 hours', now() - interval '11 days 22 hours', now() - interval '11 days 21 hours', now() - interval '11 days 19 hours', now() - interval '11 days 18 hours', 145),
  (v_inc3, v_org_id, 'INC-2026-0903', v_m2, v_op_id, v_tech1_id, 'mechanical', 'high', 'resolved', 'Sub-spindle bearing chatter at 3200 RPM', 'Audible whine and surface finish degradation on stainless shaft run.', 'Excessive axial preload play on rear angular contact bearing.', 'Shimmed bearing housing and completed 30-min thermal run-in.', now() - interval '7 days', now() - interval '6 days 23 hours', now() - interval '6 days 22 hours', now() - interval '6 days 21 hours', now() - interval '6 days 17 hours', null, 240),
  (v_inc4, v_org_id, 'INC-2026-0904', v_m1, v_op_id, v_tech1_id, 'temperature', 'medium', 'resolved', 'Coolant chiller high-temp warning', 'Coolant sump reached 34C during aluminum pocket milling.', 'Clogged heat exchanger intake mesh.', 'Cleaned mesh screen and flushed glycol loop.', now() - interval '4 days', now() - interval '3 days 23 hours', now() - interval '3 days 22 hours', now() - interval '3 days 21 hours', now() - interval '3 days 20 hours', null, 95),
  (v_inc5, v_org_id, 'INC-2026-0905', v_m3, v_op_id, v_tech1_id, 'hydraulic', 'high', 'in_progress', 'Main ram cylinder weeping oil on return stroke', 'Hydraulic oil pooling at base plate seal gland during 200T stroke.', 'Primary U-cup rod seal showing scoring from contaminated fluid.', null, now() - interval '5 hours', now() - interval '4 hours 45 minutes', now() - interval '4 hours 30 minutes', now() - interval '3 hours', null, null, null),
  (v_inc6, v_org_id, 'INC-2026-0906', v_m6, v_op_id, v_tech2_id, 'software', 'critical', 'assigned', 'Servo drive Profinet fault halts packaging conveyor', 'Line stopped with Servo Axis 3 communication timeout.', null, null, now() - interval '2 hours', now() - interval '1 hour 45 minutes', now() - interval '1 hour 30 minutes', null, null, null, null),
  (v_inc7, v_org_id, 'INC-2026-0907', v_m2, v_op_id, null, 'mechanical', 'high', 'reported', 'Turret indexing fault on tool position 6', 'Turret stalls halfway during tool change; alarm 2041 displayed.', null, null, now() - interval '35 minutes', null, null, null, null, null, null)
  on conflict (id) do nothing;

  -- Ensure machine statuses match active incidents
  update public.machines set operational_status = 'operational' where id in (v_m1, v_m4, v_m5, v_m7, v_m8);
  update public.machines set operational_status = 'under_maintenance' where id = v_m3;
  update public.machines set operational_status = 'down' where id in (v_m2, v_m6);

  -- 7. Incident Activity
  insert into public.incident_activity (organization_id, incident_id, actor_id, action_type, to_status, note, is_internal, created_at) values
  (v_org_id, v_inc5, v_op_id, 'reported', 'reported', 'Noticed hydraulic oil pooling around lower ram collar.', false, now() - interval '5 hours'),
  (v_org_id, v_inc5, v_sup_id, 'status_change', 'assigned', 'Assigned to Devon Brooks. Press isolated and locked out.', false, now() - interval '4 hours 30 minutes'),
  (v_org_id, v_inc5, v_tech1_id, 'internal_note', 'in_progress', 'Disassembled gland housing; ordering replacement rod seal from crib.', true, now() - interval '2 hours'),
  (v_org_id, v_inc6, v_op_id, 'reported', 'reported', 'Case packer conveyor stopped completely; HMI shows Axis 3 Profinet timeout.', false, now() - interval '2 hours'),
  (v_org_id, v_inc6, v_sup_id, 'status_change', 'assigned', 'Escalated to Critical and assigned Carlos Mendez.', false, now() - interval '1 hour 30 minutes'),
  (v_org_id, v_inc7, v_op_id, 'reported', 'reported', 'Tool turret jammed on station 6 during batch changeover.', false, now() - interval '35 minutes')
  on conflict do nothing;

  -- 8. Work Orders & Parts
  insert into public.work_orders (id, organization_id, work_order_number, incident_id, machine_id, assigned_to, created_by, priority, status, title, task_description, due_date, estimated_duration_minutes, actual_duration_minutes, repair_notes, accepted_at, started_at, completed_at) values
  (v_wo1, v_org_id, 'WO-2026-0901', v_inc1, v_m2, v_tech1_id, v_sup_id, 'high', 'completed', 'Replace rotary union seal on CNC-102', 'Isolate chuck hydraulic supply, extract drawtube union, replace seals.', now() - interval '17 days', 180, 195, 'Replaced rotary union and pressure tested at 28 bar.', now() - interval '17 days 22 hours', now() - interval '17 days 21 hours', now() - interval '17 days 18 hours'),
  (v_wo2, v_org_id, 'WO-2026-0902', v_inc2, v_m8, v_tech2_id, v_sup_id, 'medium', 'completed', 'Torque VSD drive phase lugs on CMP-601', 'Thermal scan and re-torque all three-phase lugs in VSD panel.', now() - interval '11 days', 120, 110, 'Phase B lug re-torqued to 45 Nm; thermal check normal.', now() - interval '11 days 22 hours', now() - interval '11 days 21 hours', now() - interval '11 days 19 hours'),
  (v_wo3, v_org_id, 'WO-2026-0903', v_inc3, v_m2, v_tech1_id, v_sup_id, 'high', 'completed', 'Re-shim sub-spindle bearing on CNC-102', 'Measure axial endplay and install calibrated shim pack.', now() - interval '6 days', 210, 225, 'Endplay restored to 0.004mm; 30-min run-in passed.', now() - interval '6 days 22 hours', now() - interval '6 days 21 hours', now() - interval '6 days 17 hours'),
  (v_wo4, v_org_id, 'WO-2026-0904', v_inc5, v_m3, v_tech1_id, v_sup_id, 'high', 'in_progress', 'Rebuild Schuler 250T ram rod seal', 'Install Viton U-cup rod seal kit and bleed hydraulic lines.', now() + interval '4 hours', 240, null, 'Disassembly complete; installing new seal kit.', now() - interval '4 hours', now() - interval '3 hours', null),
  (v_wo5, v_org_id, 'WO-2026-0905', v_inc6, v_m6, v_tech2_id, v_sup_id, 'critical', 'open', 'Diagnose Axis 3 Profinet encoder cable on PKG-401', 'Inspect Profinet patch cable, switch port, and servo encoder feedback.', now() + interval '2 hours', 90, null, '', null, null, null)
  on conflict (id) do nothing;

  insert into public.work_order_parts (organization_id, work_order_id, part_name, part_number, quantity, unit_cost, notes, added_by) values
  (v_org_id, v_wo1, 'Deublin Rotary Union Seal Kit', 'DEU-1102-RK', 1, 245.00, 'OEM high-pressure seal assembly', v_tech1_id),
  (v_org_id, v_wo3, 'NSK Precision Shim Pack', 'NSK-SHM-40', 2, 38.50, '0.02mm calibrated steel shims', v_tech1_id),
  (v_org_id, v_wo4, 'Schuler Viton Rod Seal Kit 140mm', 'SCH-RS-140V', 1, 310.00, 'Issued from maintenance crib', v_tech1_id)
  on conflict do nothing;

  -- 9. Preventive Maintenance Schedules, Checklists & Tasks
  insert into public.maintenance_schedules (id, organization_id, machine_id, assigned_to, title, description, frequency, interval_days, estimated_duration_minutes, next_due_at, is_active, created_by) values
  (v_sched1, v_org_id, v_m1, v_tech1_id, 'Weekly CNC Spindle & Way-Lube Inspection', 'Check spindle taper cleanliness, way oil reservoir, and coolant concentration.', 'weekly', 7, 45, now() + interval '3 days', true, v_sup_id),
  (v_sched2, v_org_id, v_m3, v_tech1_id, 'Monthly Hydraulic Press Safety & Filter PM', 'Light curtain verification, return filter delta-P check, and oil sampling.', 'monthly', 30, 90, now() + interval '12 days', true, v_sup_id),
  (v_sched3, v_org_id, v_m8, v_tech2_id, 'Bi-Weekly Air Compressor Condensate & Belt Check', 'Drain air receiver, inspect intake filter differential, check belt wear.', 'custom', 14, 30, now() + interval '1 day', true, v_sup_id),
  (v_sched4, v_org_id, v_m7, v_tech2_id, 'Weekly Robotic Weld Cell Torch & Wire Feed PM', 'Clean nozzle spatter, verify wire liner tension, inspect ground clamp.', 'weekly', 7, 40, now() + interval '5 days', true, v_sup_id)
  on conflict (id) do nothing;

  insert into public.maintenance_checklists (organization_id, schedule_id, item_order, step_title, instructions, is_required) values
  (v_org_id, v_sched1, 1, 'Verify way-lube pump pressure & tank level', 'Top off ISO VG 68 way oil if below 50%.', true),
  (v_org_id, v_sched1, 2, 'Inspect spindle taper & drawbar force', 'Test with pull-force gauge; minimum 11 kN.', true),
  (v_org_id, v_sched1, 3, 'Measure coolant refractometer brix', 'Target 7% to 9% concentration.', false),
  (v_org_id, v_sched2, 1, 'Test dual-channel safety light curtains', 'Verify immediate ram stop with test rod.', true),
  (v_org_id, v_sched2, 2, 'Check hydraulic return filter indicator', 'Replace element if gauge enters yellow/red zone.', true),
  (v_org_id, v_sched3, 1, 'Verify automatic condensate drain valve', 'Confirm zero standing water in air receiver.', true),
  (v_org_id, v_sched3, 2, 'Inspect intake air filter differential', 'Blow out dust or swap cartridge.', true),
  (v_org_id, v_sched4, 1, 'Clean MIG gas diffuser and replace contact tip', 'Apply anti-spatter compound.', true)
  on conflict do nothing;

  -- Historical completed + overdue + due PM tasks
  insert into public.maintenance_tasks (organization_id, schedule_id, machine_id, assigned_to, task_code, status, due_at, completed_at, completed_by, actual_duration_minutes, completion_notes) values
  (v_org_id, v_sched1, v_m1, v_tech1_id, 'PM-2026-0901', 'completed', now() - interval '11 days', now() - interval '11 days', v_tech1_id, 40, 'All checkpoints passed; topped off way oil.'),
  (v_org_id, v_sched1, v_m1, v_tech1_id, 'PM-2026-0902', 'completed', now() - interval '4 days', now() - interval '4 days', v_tech1_id, 42, 'Spindle pull force 12.4 kN.'),
  (v_org_id, v_sched3, v_m8, v_tech2_id, 'PM-2026-0903', 'completed', now() - interval '13 days', now() - interval '13 days', v_tech2_id, 28, 'Replaced intake filter cartridge.'),
  (v_org_id, v_sched4, v_m7, v_tech2_id, 'PM-2026-0904', 'overdue', now() - interval '2 days', null, null, null, ''),
  (v_org_id, v_sched3, v_m8, v_tech2_id, 'PM-2026-0905', 'due', now() + interval '10 hours', null, null, null, '')
  on conflict do nothing;

  -- 10. Notifications
  insert into public.notifications (organization_id, user_id, type, title, message, entity_type, entity_id, action_url, is_read) values
  (v_org_id, v_owner_id, 'critical_failure', 'CRITICAL Breakdown: PKG-401', 'Krones Automatic Case Packer — Servo drive Profinet fault halts packaging conveyor', 'incident', v_inc6, '/incidents/' || v_inc6::text, false),
  (v_org_id, v_sup_id, 'breakdown_reported', 'New Breakdown: CNC-102', 'DMG Mori NLX-2500 Lathe — Turret indexing fault on tool position 6', 'incident', v_inc7, '/incidents/' || v_inc7::text, false),
  (v_org_id, v_tech2_id, 'work_order_assigned', 'Work Order WO-2026-0905', 'PKG-401 — Diagnose Axis 3 Profinet encoder cable on PKG-401', 'work_order', v_wo5, '/work-orders', false),
  (v_org_id, v_tech1_id, 'technician_assigned', 'Assigned Incident INC-2026-0905', 'HYD-201 — Main ram cylinder weeping oil on return stroke', 'incident', v_inc5, '/incidents/' || v_inc5::text, true)
  on conflict do nothing;

  -- 11. Audit Logs
  insert into public.audit_logs (organization_id, actor_id, action, entity_type, entity_id, metadata, created_at) values
  (v_org_id, v_owner_id, 'organization.created', 'organization', v_org_id, '{"name":"Apex Precision Manufacturing (Demo)"}'::jsonb, now() - interval '20 days'),
  (v_org_id, v_sup_id, 'incident.reported', 'incident', v_inc6, '{"incident_code":"INC-2026-0906","priority":"critical"}'::jsonb, now() - interval '2 hours'),
  (v_org_id, v_owner_id, 'organization_settings.updated', 'organization_settings', v_org_id, '{"hourly_downtime_loss_rate":520}'::jsonb, now() - interval '5 days')
  on conflict do nothing;
end $$;
