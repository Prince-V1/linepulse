"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  CalendarClock,
  ClipboardList,
  Cpu,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { RoleBadge } from "@/components/ui/status-badge";
import type { UserRole } from "@/types/database";

interface AppShellProps {
  children: React.ReactNode;
  userFullName: string;
  userEmail: string;
  role: UserRole;
  organizationName: string;
  isDemo?: boolean;
  unreadNotifications?: number;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: UserRole[];
}

const PRIMARY_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Machines", href: "/machines", icon: Cpu },
  { label: "QR Scanner", href: "/scan", icon: QrCode },
  { label: "Incidents", href: "/incidents", icon: AlertTriangle },
  { label: "Work Orders", href: "/work-orders", icon: ClipboardList },
  { label: "Preventive PM", href: "/maintenance", icon: CalendarClock },
  {
    label: "Technicians",
    href: "/technicians",
    icon: Wrench,
    roles: ["owner", "supervisor", "technician"],
  },
  {
    label: "Analytics",
    href: "/analytics",
    icon: BarChart3,
    roles: ["owner", "supervisor"],
  },
  {
    label: "Reports",
    href: "/reports",
    icon: FileSpreadsheet,
    roles: ["owner", "supervisor"],
  },
];

const SECONDARY_NAV: NavItem[] = [
  { label: "Notifications", href: "/notifications", icon: Bell },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    roles: ["owner", "supervisor"],
  },
  {
    label: "Admin Console",
    href: "/admin",
    icon: ShieldCheck,
    roles: ["owner"],
  },
  {
    label: "Team & Roles",
    href: "/admin/users",
    icon: Users,
    roles: ["owner"],
  },
  { label: "Profile", href: "/profile", icon: User },
];

export function AppShell({
  children,
  userFullName,
  userEmail,
  role,
  organizationName,
  isDemo = false,
  unreadNotifications = 0,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const visiblePrimary = PRIMARY_NAV.filter(
    (item) => !item.roles || item.roles.includes(role)
  );
  const visibleSecondary = SECONDARY_NAV.filter(
    (item) => !item.roles || item.roles.includes(role)
  );

  async function handleSignOut() {
    setSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function handleGlobalSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    if (q.toUpperCase().startsWith("INC-")) {
      router.push(`/incidents?q=${encodeURIComponent(q)}`);
    } else if (q.toUpperCase().startsWith("WO-")) {
      router.push(`/work-orders?q=${encodeURIComponent(q)}`);
    } else {
      router.push(`/machines?q=${encodeURIComponent(q)}`);
    }
  }

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen bg-[#F5F6F4] text-[#171A1D]">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-[#171A1D] text-[#E8ECEF] lg:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-white/10 px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-[#F28B35] text-[#171A1D]">
            <Activity className="h-4.5 w-4.5 stroke-[2.4]" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-tight text-white">
              LinePulse
            </div>
            <div className="truncate text-[11px] text-[#9AA4AE]">
              {organizationName}
            </div>
          </div>
        </div>

        {isDemo ? (
          <div className="mx-3 mt-3 rounded border border-[#F28B35]/35 bg-[#F28B35]/10 px-2.5 py-1.5 text-[11px] font-medium text-[#F6B076]">
            Demo Plant Environment
          </div>
        ) : null}

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          <div>
            <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-[#7B8591]">
              Operations
            </p>
            <ul className="space-y-0.5">
              {visiblePrimary.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                        active
                          ? "bg-[#20272D] text-white border-l-2 border-[#F28B35]"
                          : "text-[#B6BFC8] hover:bg-white/5 hover:text-white"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-[#F28B35]" : "text-[#8A95A0]"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-[#7B8591]">
              System
            </p>
            <ul className="space-y-0.5">
              {visibleSecondary.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors",
                        active
                          ? "bg-[#20272D] text-white border-l-2 border-[#F28B35]"
                          : "text-[#B6BFC8] hover:bg-white/5 hover:text-white"
                      )}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon
                          className={cn(
                            "h-4 w-4 shrink-0",
                            active ? "text-[#F28B35]" : "text-[#8A95A0]"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.href === "/notifications" && unreadNotifications > 0 ? (
                        <span className="rounded-full bg-[#F28B35] px-1.5 py-0.5 text-[10px] font-bold text-[#171A1D]">
                          {unreadNotifications > 99 ? "99+" : unreadNotifications}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-white">
                {userFullName || userEmail}
              </div>
              <div className="truncate text-[11px] text-[#8A95A0]">
                {userEmail}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <RoleBadge role={role} />
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-[#B6BFC8] hover:bg-white/10 hover:text-white cursor-pointer"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Compact Top Bar */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#D8DDE2] bg-white px-4 lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#D8DDE2] text-[#20272D] hover:bg-[#E8ECEF] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            <Link
              href="/dashboard"
              className="flex items-center gap-2 font-bold text-[#171A1D] lg:hidden"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded bg-[#F28B35] text-[#171A1D]">
                <Activity className="h-4 w-4" />
              </span>
              <span className="text-sm">LinePulse</span>
            </Link>

            <form
              onSubmit={handleGlobalSearch}
              className="hidden sm:flex items-center relative w-64 md:w-80"
            >
              <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#7B8591]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search machines, INC-, WO-..."
                aria-label="Global search"
                className="h-8 w-full rounded-md border border-[#D8DDE2] bg-[#F5F6F4] pl-8 pr-3 text-xs text-[#171A1D] placeholder:text-[#7B8591] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F28B35]"
              />
            </form>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/incidents?new=1"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#F28B35] px-3 text-xs font-semibold text-[#171A1D] hover:bg-[#e17b24]"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Report Breakdown</span>
              <span className="sm:hidden">Report</span>
            </Link>

            <Link
              href="/scan"
              className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-md border border-[#D8DDE2] bg-white px-2.5 text-xs font-medium text-[#20272D] hover:bg-[#E8ECEF]"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Scan</span>
            </Link>

            <Link
              href="/notifications"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#D8DDE2] bg-white text-[#20272D] hover:bg-[#E8ECEF]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D84D4D] px-1 text-[10px] font-bold text-white">
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              ) : null}
            </Link>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 py-5 pb-24 lg:px-6 lg:py-6 lg:pb-8">
          <div className="mx-auto max-w-[1400px]">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile quick navigation"
        className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#D8DDE2] bg-white lg:hidden"
      >
        {[
          { label: "Home", href: "/dashboard", icon: LayoutDashboard },
          { label: "Machines", href: "/machines", icon: Cpu },
          { label: "Scan QR", href: "/scan", icon: QrCode },
          { label: "Incidents", href: "/incidents", icon: AlertTriangle },
          { label: "Tasks", href: "/work-orders", icon: ClipboardList },
        ].map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium",
                active ? "text-[#F28B35]" : "text-[#5C6670]"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#171A1D]/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[#171A1D] text-[#E8ECEF]">
            <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded bg-[#F28B35] text-[#171A1D]">
                  <Activity className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold text-white">LinePulse</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1 text-[#9AA4AE] hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
              <div className="px-2">
                <div className="text-xs font-medium text-white">{userFullName}</div>
                <div className="text-[11px] text-[#9AA4AE] mb-2">{organizationName}</div>
                <RoleBadge role={role} />
              </div>
              <ul className="space-y-1">
                {[...visiblePrimary, ...visibleSecondary].map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium",
                          active
                            ? "bg-[#20272D] text-white border-l-2 border-[#F28B35]"
                            : "text-[#B6BFC8] hover:bg-white/5 hover:text-white"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="border-t border-white/10 p-3">
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-white/15 py-2 text-xs font-medium text-white hover:bg-white/10"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
