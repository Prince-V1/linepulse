# LinePulse

> **Every Machine. Every Minute. Under Control.**

Smart Factory Operations & Maintenance Management Platform (Industrial SaaS / CMMS) designed for small and medium-sized manufacturing businesses.

- **Live Production Application:** https://linepulse-three.vercel.app
- **Public GitHub Repository:** https://github.com/Prince-V1/linepulse

---

## 1. Project Name & Overview

**LinePulse** is a full-stack, multi-tenant Computerized Maintenance Management System (CMMS) and factory operations platform. It unifies machine operators, maintenance technicians, production supervisors, and factory owners in a single real-time operational hub backed by PostgreSQL Row Level Security (RLS).

## 2. Problem Statement

Small and medium-sized manufacturing plants frequently rely on paper logs, ad-hoc messaging apps, or disconnected spreadsheets to report machine breakdowns and schedule preventive maintenance. As a result, downtime goes untracked, technician dispatches are delayed, recurring asset failures remain invisible, and plant leaders lack verified reliability metrics (MTTR, MTBF, maintenance compliance, and downtime cost impact).

## 3. Selected Vertical

**Industry** (Industrial SaaS / CMMS / Manufacturing Operations)

## 4. Target Audience

- **Factory Owners & Plant Administrators:** Oversee plant-wide asset availability, manage employee permissions, configure financial downtime loss rates, and inspect audit logs and cost analytics.
- **Production Supervisors:** Triage floor breakdowns, set priorities, dispatch maintenance technicians, manage work orders, and review recurring failure patterns.
- **Maintenance Technicians:** Accept assigned work orders, execute preventive maintenance checklists, record root-cause diagnoses, log spare parts consumed, and upload repair photographs.
- **Machine Operators:** Scan machine-specific QR labels on the shop floor, view machine specifications, submit structured breakdown reports with fault photos, and track repair progress.

## 5. Real-World Problem Being Addressed

Unplanned industrial downtime erodes manufacturing throughput and margin. Without structured breakdown lifecycles, machine-level QR identification, and automated preventive maintenance recurrence, factories suffer from:
- Slow fault escalation between floor operators and maintenance teams.
- Missing root-cause and spare-parts history on critical machinery.
- Overdue preventive maintenance leading to avoidable catastrophic failures.
- Zero tenant-isolated digital audit trail or accurate downtime cost accounting.

## 6. Proposed Solution

LinePulse provides an end-to-end closed-loop maintenance workflow:
1. **Asset Registration & Opaque QR Tagging:** Every machine receives a cryptographically random QR token (`/machine/[qrToken]`) printable as an industrial asset tag.
2. **Shop-Floor QR Scanning & Fast Breakdown Reporting:** Operators scan tags with a mobile camera (`/scan`) and submit breakdown reports with category, priority, and validated fault photos.
3. **Database-Synced Machine Status & Triage:** Creating an incident automatically updates machine status, records timestamped activity, and notifies plant supervisors.
4. **Structured Incident & Work Order Execution:** Incidents transition cleanly through `Reported → Acknowledged → Assigned → In Progress → Resolved → Closed`, linked to technician work orders and spare parts logs.
5. **Database-Driven Preventive Maintenance:** Recurring daily/weekly/monthly/custom schedules generate upcoming and overdue tasks server-side via PostgreSQL functions and triggers.
6. **Verified Operational Analytics & CSV Exports:** Computes Total Downtime, MTTR, MTBF (only when sufficient operating-time and failure records exist), PM compliance, recurring failure clusters, and estimated downtime cost.

## 7. Key Features

- **Role-Based Access Control (RBAC):** Dedicated permissions for `owner`, `supervisor`, `technician`, and `operator` enforced in both Next.js server handlers and Supabase RLS.
- **Dynamic Role-Aware Dashboard:** Real-time KPIs, machine status distribution, daily downtime trend, critical alerts, upcoming PM, and technician workload with `Today`, `7d`, `30d`, `90d`, and `Custom` date filters.
- **Machine Registry & Printable QR Labels:** Full CRUD, department assignment, staff assignment, archival (preserving history), printable QR tags, and PNG export.
- **Mobile & Desktop QR Scanner:** Camera QR decoding (`html5-qrcode`) plus manual token lookup.
- **Breakdown Reporting & Incident Lifecycle:** Duplicate-submission protection (idempotency keys + 2-minute dedup), validated image uploads (JPEG/PNG/WebP <= 5 MB with magic-byte verification), internal vs. public activity notes, and supervisor reopen flow.
- **Work Orders & Spare Parts Tracking:** Convert incidents to work orders, track estimated vs. actual repair duration, and record parts quantities and unit costs.
- **Preventive Maintenance Engine:** Custom inspection checklists, mandatory step verification, and server-side recurrence generation (`sync_maintenance_tasks`).
- **Analytics & CSV Reporting:** Recharts visualizations, recurring failure detection, grounded operational insights, and formula-injection-safe CSV exports.
- **In-App Notifications & Admin Console:** Unread alert tracking, employee invitations, department management, and append-only audit logs.

## 8. Complete Technology Stack

- **Frontend:** Next.js 15.5 (App Router), React 19, TypeScript, Tailwind CSS v4, Radix UI / shadcn-style primitives, Lucide React, Recharts, Sonner
- **Forms & Validation:** React Hook Form, Zod, `@hookform/resolvers`
- **QR Generation & Scanning:** `qrcode`, `html5-qrcode`
- **Backend & Database:** Next.js Route Handlers & Server Components, Supabase PostgreSQL 17, Supabase Auth (`@supabase/ssr`), Supabase Storage (private `fault-photos` bucket), PostgreSQL Row Level Security (RLS)
- **Testing:** Vitest (`tests/*.test.ts`)
- **Deployment:** GitHub (`Prince-V1/linepulse`), Vercel, Supabase Cloud

## 9. System Architecture

```text
Browser / Shop-Floor Mobile
   │  (HTTPS, Cookie-backed Supabase Auth session)
   ▼
Next.js Middleware (src/middleware.ts)
   │  Validates JWT via supabase.auth.getClaims() & protects private/admin routes
   ▼
Next.js App Router (Server Components + API Route Handlers)
   │  Role checks (src/lib/auth/context.ts), Zod validation, rate limiting
   ▼
Supabase Cloud (PostgreSQL 17 + Auth + Private Storage)
   ├── private.* SECURITY DEFINER membership helpers (unexposed schema)
   ├── Row Level Security policies on all 17 public tables & storage.objects
   └── Triggers & RPCs (incident lifecycle sync, PM recurrence, onboarding)
```

## 10. Database Overview

Normalized PostgreSQL schema defined across `supabase/migrations/001_initial_schema.sql` through `004_security_and_fk_indexes.sql`:

1. `organizations` — Multi-tenant manufacturing workspaces
2. `profiles` — User identity profiles synced from `auth.users`
3. `organization_members` — Tenant membership, active status, and `role` (`owner`, `supervisor`, `operator`, `technician`)
4. `organization_invitations` — Tokenized employee onboarding invitations
5. `departments` — Production lines and maintenance bays
6. `machines` — Industrial asset registry with unique `(organization_id, machine_code)` and opaque `qr_token`
7. `machine_assignments` — Operator and lead technician bindings
8. `incidents` — Breakdown records, priority, status lifecycle, downtime duration, and `idempotency_key`
9. `incident_activity` — Chronological activity log supporting internal maintenance notes
10. `work_orders` — Repair and maintenance execution orders
11. `work_order_parts` — Spare parts quantity and cost tracking
12. `maintenance_schedules` — Recurring preventive maintenance definitions
13. `maintenance_checklists` — Ordered inspection steps per schedule
14. `maintenance_tasks` — Generated scheduled/due/overdue/completed PM instances
15. `notifications` — Read/unread operational notifications (`in_app`, with `email`/`whatsapp` channel schema readiness)
16. `audit_logs` — Append-only administrative and operational audit trail
17. `organization_settings` — Hourly downtime loss rate, currency, and alert toggles

## 11. Security Implementation

- **Tenant Isolation via RLS:** Every organization-owned table enforces `(select private.is_org_member(organization_id))` in PostgreSQL RLS. Cross-organization reads/writes return zero rows or permission errors.
- **No Privilege Escalation:** Role authorization reads from `organization_members` (never client-editable `user_metadata`), and only `owner` members can modify roles or invite employees. Owners cannot self-demote or deactivate themselves.
- **Server-Verified Auth & Middleware:** `src/middleware.ts` validates JWT claims via `supabase.auth.getClaims()`, and Server Components/APIs verify user identity via `supabase.auth.getUser()`.
- **Opaque QR Tokens:** Machine QR routes (`/machine/[qrToken]`) use 128-bit random hex tokens and require authenticated org membership before displaying asset data.
- **Secure File Uploads:** `/api/uploads/photo` enforces authentication, rate limiting, <= 5 MB file size, MIME allowlist, and binary magic-byte verification into a private Storage bucket accessed via short-lived signed URLs.
- **CSV Injection & Abuse Protection:** CSV exports neutralize leading `=`, `+`, `-`, `@`, `\t`, `\r` characters; sensitive write endpoints use sliding-window rate limiting and Zod validation.
- **Zero Exposed Secrets:** `SUPABASE_SERVICE_ROLE_KEY` is never exposed to browser bundles or committed to Git.

## 12. Installation Instructions

```bash
git clone https://github.com/Prince-V1/linepulse.git
cd linepulse
npm install
cp .env.example .env.local
```

Configure `.env.local` with your Supabase project credentials, apply the SQL migrations in `supabase/migrations/` (and optionally `supabase/seed_demo.sql`) to your Supabase PostgreSQL database, then start the development server:

```bash
npm run dev
```

Verify types, unit tests, and production build:

```bash
npm run typecheck
npm test
npm run build
```

## 13. Environment Variable Configuration

See [.env.example](.env.example):

| Variable | Visibility | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public | Supabase publishable API key (`sb_publishable_...`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Legacy Supabase anon key (compatibility fallback) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only (Optional) | Enables instant admin user provisioning without invite links |
| `NEXT_PUBLIC_APP_URL` | Public | Canonical application URL (e.g. `https://linepulse-three.vercel.app`) |
| `GEMINI_API_KEY` | Server-only (Optional) | Reserved for optional external AI maintenance summarization |

## 14. Deployment Instructions

1. Push the `main` branch to GitHub (`Prince-V1/linepulse`).
2. Provision a Supabase Cloud project and run migrations `001`–`004` from `supabase/migrations/`.
3. *(Optional for Google OAuth)* In **Supabase Dashboard → Authentication → Providers → Google**, enable Google OAuth with your Google Cloud OAuth Client ID and Client Secret, and add `https://linepulse-three.vercel.app/auth/callback` under **Authentication → URL Configuration → Redirect URLs**.
4. Import or link the repository in Vercel (`vercel link`).
5. Configure the environment variables listed above in Vercel Project Settings (`Production`).
6. Deploy with `vercel --prod`.
7. Verify `/api/health` returns `{"status":"ok","database":"connected"}` and test login + RLS isolation on the live URL.

## 15. Public Live Application URL

https://linepulse-three.vercel.app

## 16. Public GitHub Repository URL

https://github.com/Prince-V1/linepulse

## 17. Access & Evaluation Instructions

1. Register a new factory workspace at https://linepulse-three.vercel.app/register (or sign in via Google OAuth once enabled in Supabase Auth Providers).
2. Invite operators, maintenance technicians, and supervisors from **Admin Console → Team & Roles** (`/admin/users`) to evaluate role-based permissions across the organization.

Sample plant credentials (Apex Precision Manufacturing) for hackathon evaluation sign-in at https://linepulse-three.vercel.app/login:

| Role | Email | Password | Capabilities |
|---|---|---|---|
| Factory Owner | `owner.demo@linepulse.app` | `LinePulseDemo!2026` | Full plant overview, admin users, audit logs, settings, analytics |
| Production Supervisor | `supervisor.demo@linepulse.app` | `LinePulseDemo!2026` | Triage incidents, assign technicians, create work orders & PM schedules |
| Maintenance Technician | `tech.demo@linepulse.app` | `LinePulseDemo!2026` | Accept work orders, log spare parts, record diagnosis, complete PM checklists |
| Machine Operator | `operator.demo@linepulse.app` | `LinePulseDemo!2026` | Scan QR labels, report breakdowns with photos, track incident status |

> Each registered organization is isolated from all other organizations via PostgreSQL Row Level Security.

## 18. Assumptions & Known Limitations

- **External Email / WhatsApp Dispatch:** In-app notifications are fully operational; `email_notifications_enabled` and `whatsapp_notifications_enabled` settings store channel preferences ready for future SMTP/Resend or Twilio webhook integration.
- **Preventive Maintenance Scheduling Cadence:** Recurring PM tasks are generated server-side via the PostgreSQL `sync_maintenance_tasks` RPC (triggered on schedule creation and dashboard/maintenance loads) rather than relying on frontend timers; for unattended overnight generation without active user sessions, attach a `pg_cron` job calling `sync_maintenance_tasks`.
- **Rate Limiter Scope:** The built-in sliding-window limiter (`src/lib/rate-limit.ts`) operates per serverless instance in memory; high-volume multi-region deployments should pair it with Redis/Upstash.
- **AI Maintenance Insights:** Grounded maintenance insights on `/analytics` surface verified recurring failure facts and supporting incident IDs strictly from authorized organization data without speculative failure predictions.
