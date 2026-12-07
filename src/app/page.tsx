import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Cpu,
  QrCode,
  ShieldCheck,
  Wrench,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F5F6F4] text-[#171A1D]">
      {/* Top Header */}
      <header className="border-b border-[#D8DDE2] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded bg-[#171A1D] text-[#F28B35]">
              <Activity className="h-5 w-5 stroke-[2.4]" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#171A1D]">
                LinePulse
              </span>
              <span className="ml-2 hidden rounded border border-[#D8DDE2] bg-[#F5F6F4] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#5C6670] sm:inline-block">
                Industrial CMMS
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-md border border-[#D8DDE2] bg-white px-3.5 py-2 text-xs font-semibold text-[#20272D] hover:bg-[#E8ECEF]"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="rounded-md bg-[#F28B35] px-3.5 py-2 text-xs font-semibold text-[#171A1D] hover:bg-[#e17b24]"
            >
              Create Factory Workspace
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b border-[#D8DDE2] bg-[#171A1D] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-20">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#F28B35]">
              Smart Factory Operations & Maintenance Platform
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              Every Machine. Every Minute.{" "}
              <span className="text-[#F28B35]">Under Control.</span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#B6BFC8] sm:text-base">
              LinePulse unifies machine operators, maintenance technicians,
              production supervisors, and factory owners in one tenant-isolated
              CMMS workspace. Scan machine QR codes on the shop floor, dispatch
              repairs in seconds, schedule preventive maintenance, and measure real
              MTTR and downtime cost.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/login?demo=1"
                className="inline-flex items-center gap-2 rounded-md bg-[#F28B35] px-5 py-2.5 text-sm font-semibold text-[#171A1D] hover:bg-[#e17b24]"
              >
                Explore Live Demo Plant
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10"
              >
                Register Your Factory
              </Link>
            </div>
          </div>

          {/* Operational Loop Summary Card */}
          <div className="lg:col-span-5">
            <div className="rounded-md border border-white/15 bg-[#20272D] p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#9AA4AE]">
                  Closed-Loop Maintenance Lifecycle
                </span>
                <span className="rounded bg-[#23845B]/20 px-2 py-0.5 text-[11px] font-semibold text-[#6BD4A6]">
                  RLS Isolated
                </span>
              </div>
              <ol className="mt-4 space-y-3.5 text-sm">
                {[
                  {
                    step: "01",
                    title: "QR Scan & Breakdown Report",
                    desc: "Operator scans the machine label and logs fault category, priority & photo.",
                  },
                  {
                    step: "02",
                    title: "Supervisor Triage & Dispatch",
                    desc: "Automatic status sync, supervisor alerts, and technician work order assignment.",
                  },
                  {
                    step: "03",
                    title: "Technician Repair & Parts Log",
                    desc: "Diagnosis notes, spare parts consumed, duration tracking & resolution.",
                  },
                  {
                    step: "04",
                    title: "Preventive PM & MTTR Analytics",
                    desc: "Recurring PM checklists, compliance rates, downtime cost & CSV exports.",
                  },
                ].map((item) => (
                  <li key={item.step} className="flex items-start gap-3">
                    <span className="mt-0.5 rounded bg-[#171A1D] px-2 py-0.5 font-mono text-xs font-bold text-[#F28B35]">
                      {item.step}
                    </span>
                    <div>
                      <div className="font-semibold text-white">{item.title}</div>
                      <div className="text-xs text-[#9AA4AE]">{item.desc}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <h2 className="text-xl font-bold tracking-tight text-[#171A1D] sm:text-2xl">
            Built for Real Shop-Floor Execution
          </h2>
          <p className="mt-1.5 text-sm text-[#5C6670]">
            Every module maps directly to factory floor workflows with strict
            role-based access control and PostgreSQL Row Level Security.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Cpu,
              title: "Machine Registry & Asset Health",
              desc: "Track machine codes, serial numbers, departments, maintenance intervals, operator assignments, and real-time operational status.",
            },
            {
              icon: QrCode,
              title: "Shop-Floor QR Labels & Scanner",
              desc: "Generate printable QR asset tags with opaque tokens. Operators scan via mobile camera to inspect specs or report breakdowns instantly.",
            },
            {
              icon: AlertTriangle,
              title: "Structured Incident Lifecycle",
              desc: "Full workflow from Reported → Acknowledged → Assigned → In Progress → Resolved → Closed with immutable timestamped activity logs.",
            },
            {
              icon: ClipboardList,
              title: "Work Orders & Spare Parts",
              desc: "Convert breakdowns or PM tasks into technician work orders. Log estimated vs actual repair durations and spare parts used.",
            },
            {
              icon: CalendarCheck,
              title: "Preventive Maintenance Engine",
              desc: "Configure daily, weekly, monthly, or custom schedules with mandatory inspection checklists and server-side task generation.",
            },
            {
              icon: BarChart3,
              title: "Downtime & MTTR Analytics",
              desc: "Real database-backed MTTR, MTBF (when operating-time records allow), maintenance compliance, recurring failure analysis, and CSV exports.",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-md border border-[#D8DDE2] bg-white p-5"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded bg-[#E8ECEF] text-[#20272D]">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="mt-3.5 text-sm font-semibold text-[#171A1D]">
                  {feat.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5C6670]">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Role Matrix */}
      <section className="border-t border-[#D8DDE2] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#171A1D]">
                Four Dedicated Industrial Roles
              </h2>
              <p className="mt-1 text-xs text-[#5C6670] sm:text-sm">
                Enforced both in Next.js server handlers and Supabase PostgreSQL RLS policies.
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#23845B]">
              <ShieldCheck className="h-4 w-4" />
              Organization-level tenant isolation
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                role: "Factory Owner",
                items: [
                  "Full plant overview & audit logs",
                  "Manage employees & role permissions",
                  "Configure downtime hourly cost rate",
                  "Access all analytics & CSV reports",
                ],
              },
              {
                role: "Production Supervisor",
                items: [
                  "Review breakdown reports & alerts",
                  "Assign technicians & set priorities",
                  "Create work orders & PM schedules",
                  "Monitor operational KPIs",
                ],
              },
              {
                role: "Maintenance Technician",
                items: [
                  "Accept assigned work orders",
                  "Record diagnosis & repair notes",
                  "Log spare parts & upload photos",
                  "Complete PM inspection checklists",
                ],
              },
              {
                role: "Machine Operator",
                items: [
                  "Scan machine QR codes on floor",
                  "Submit fast breakdown reports",
                  "Attach fault photographs",
                  "Track status of reported issues",
                ],
              },
            ].map((card) => (
              <div
                key={card.role}
                className="rounded-md border border-[#D8DDE2] bg-[#F5F6F4] p-4"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#171A1D]">
                  <Wrench className="h-4 w-4 text-[#F28B35]" />
                  <span>{card.role}</span>
                </div>
                <ul className="mt-3 space-y-2">
                  {card.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-[#424B54]"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#23845B]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#D8DDE2] bg-[#171A1D] py-6 text-xs text-[#9AA4AE]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <span>LinePulse — Smart Factory Operations & Maintenance Management</span>
          <span>Every Machine. Every Minute. Under Control.</span>
        </div>
      </footer>
    </div>
  );
}
