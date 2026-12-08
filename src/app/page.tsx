import Link from "next/link";
import {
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
import { LinePulseLogo } from "@/components/brand/linepulse-logo";
import { FactoryFloorIllustration } from "@/components/illustrations/factory-vectors";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F5F6F4] text-[#171A1D]">
      {/* Industrial Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[#D8DDE2] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <LinePulseLogo size="md" subtitle="INDUSTRIAL CMMS" />
          </div>

          <nav className="hidden items-center gap-6 text-xs font-medium text-[#424B54] md:flex">
            <Link href="/machines" className="hover:text-[#171A1D]">
              Machines
            </Link>
            <Link href="/incidents" className="hover:text-[#171A1D]">
              Incidents
            </Link>
            <Link href="/work-orders" className="hover:text-[#171A1D]">
              Work Orders
            </Link>
            <Link href="/maintenance" className="hover:text-[#171A1D]">
              Preventive PM
            </Link>
            <Link href="/analytics" className="hover:text-[#171A1D]">
              Analytics
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/scan"
              className="hidden rounded-md border border-[#D8DDE2] bg-white px-3 py-2 text-xs font-semibold text-[#20272D] hover:bg-[#E8ECEF] sm:inline-flex items-center gap-1.5"
            >
              <QrCode className="h-3.5 w-3.5" />
              QR Scanner
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#F28B35] px-4 py-2 text-xs font-semibold text-[#171A1D] hover:bg-[#e17b24] transition-colors"
            >
              Open Operations Console
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section with Custom 2D Flat Vector Illustration */}
      <section className="border-b border-[#D8DDE2] bg-[#171A1D] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#F28B35]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#23845B]" />
              Smart Factory Operations & Maintenance
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl leading-[1.12]">
              Every Machine. Every Minute.{" "}
              <span className="text-[#F28B35]">Under Control.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#B6BFC8] sm:text-base">
              LinePulse connects machine operators, maintenance technicians,
              supervisors, and plant directors on one unified shop-floor platform.
              Scan machine QR tags, dispatch repairs in seconds, automate
              preventive maintenance, and track verified MTTR and downtime cost.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-md bg-[#F28B35] px-5 py-2.5 text-sm font-semibold text-[#171A1D] hover:bg-[#e17b24] transition-colors"
              >
                Enter Plant Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/incidents?new=1"
                className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition-colors"
              >
                <AlertTriangle className="h-4 w-4 text-[#F28B35]" />
                Report Breakdown
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-xs">
              <div>
                <div className="font-mono text-lg font-bold text-white">QR Tag</div>
                <div className="text-[#9AA4AE]">Opaque asset routing</div>
              </div>
              <div>
                <div className="font-mono text-lg font-bold text-white">MTTR / MTBF</div>
                <div className="text-[#9AA4AE]">Live Postgres telemetry</div>
              </div>
              <div>
                <div className="font-mono text-lg font-bold text-white">RLS Guarded</div>
                <div className="text-[#9AA4AE]">Tenant-isolated data</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-md border border-white/10 bg-[#20272D]/50 p-3">
              <FactoryFloorIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* Core Operational Modules */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-8 max-w-2xl">
          <h2 className="text-xl font-bold tracking-tight text-[#171A1D] sm:text-2xl">
            Closed-Loop Manufacturing Maintenance
          </h2>
          <p className="mt-1.5 text-sm text-[#5C6670]">
            Purpose-built modules engineered for real shop-floor speed, zero clutter,
            and full database traceability.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Cpu,
              href: "/machines",
              title: "Machine Registry & Asset Health",
              desc: "Track machine codes, serial numbers, departments, maintenance intervals, staff assignments, and live operational state.",
            },
            {
              icon: QrCode,
              href: "/scan",
              title: "Shop-Floor QR Labels & Scanner",
              desc: "Printable asset tags backed by 128-bit opaque tokens. Scan via mobile camera to inspect machine specs or report faults.",
            },
            {
              icon: AlertTriangle,
              href: "/incidents",
              title: "Structured Incident Lifecycle",
              desc: "Transition breakdowns cleanly from Reported → Acknowledged → Assigned → In Progress → Resolved → Closed.",
            },
            {
              icon: ClipboardList,
              href: "/work-orders",
              title: "Work Orders & Spare Parts",
              desc: "Dispatch repair jobs, log estimated vs. actual repair durations, and track spare part quantities and costs.",
            },
            {
              icon: CalendarCheck,
              href: "/maintenance",
              title: "Preventive Maintenance Engine",
              desc: "Database-driven recurring schedules with mandatory inspection checklists and overdue compliance tracking.",
            },
            {
              icon: BarChart3,
              href: "/analytics",
              title: "Downtime & MTTR Analytics",
              desc: "Real database-computed MTTR, MTBF, recurring failure clusters, downtime cost estimates, and CSV exports.",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <Link
                key={feat.title}
                href={feat.href}
                className="group rounded-md border border-[#D8DDE2] bg-white p-5 transition-colors hover:border-[#F28B35]"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded bg-[#E8ECEF] text-[#20272D] group-hover:bg-[#F28B35]/15 group-hover:text-[#9B4D0D] transition-colors">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="mt-3.5 text-sm font-semibold text-[#171A1D]">
                  {feat.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5C6670]">
                  {feat.desc}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Role Architecture Strip */}
      <section className="border-t border-[#D8DDE2] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-[#171A1D]">
                Four Specialized Plant Roles
              </h2>
              <p className="mt-1 text-xs text-[#5C6670]">
                Enforced via server-side RBAC and PostgreSQL Row Level Security policies.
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
                  "Plant-wide oversight & audit logs",
                  "Team roles & department structure",
                  "Downtime cost rate configuration",
                ],
              },
              {
                role: "Production Supervisor",
                items: [
                  "Triage incoming fault reports",
                  "Assign technicians & priorities",
                  "Create work orders & PM plans",
                ],
              },
              {
                role: "Maintenance Technician",
                items: [
                  "Accept & execute work orders",
                  "Log root cause & spare parts",
                  "Complete PM checklists",
                ],
              },
              {
                role: "Machine Operator",
                items: [
                  "Scan QR tags on the floor",
                  "Report faults with photographs",
                  "Track breakdown resolution",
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
