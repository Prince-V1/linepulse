"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CalendarClock,
  ClipboardList,
  Cpu,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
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
import { cn } from "@/lib/utils";
import { LinePulseLogo } from "@/components/brand/linepulse-logo";
import { RoleBadge } from "@/components/ui/status-badge";
import type { UserRole } from "@/types/database";

interface AppShellProps {
  children: React.ReactNode;
  userFullName: string;
  userEmail: string;
  role: UserRole;
  organizationName: string;
  unreadNotifications?: number;
}

interface SearchResults {
  machines: Array<{
    id: string;
    name: string;
    machine_code: string;
    operational_status: string;
    factory_location: string;
  }>;
  incidents: Array<{
    id: string;
    incident_code: string;
    title: string;
    status: string;
    priority: string;
  }>;
  workOrders: Array<{
    id: string;
    work_order_number: string;
    title: string;
    status: string;
    priority: string;
  }>;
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
  unreadNotifications = 0,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const visiblePrimary = PRIMARY_NAV.filter(
    (item) => !item.roles || item.roles.includes(role)
  );
  const visibleSecondary = SECONDARY_NAV.filter(
    (item) => !item.roles || item.roles.includes(role)
  );

  // Close search dropdown when clicking outside
  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  // Fast debounced live search
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setResults(null);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as SearchResults;
          setResults(data);
          setDropdownOpen(true);
        }
      } catch {
        // aborted or offline
      } finally {
        setSearching(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  function navigateFromSearch(qRaw: string) {
    const q = qRaw.trim();
    setDropdownOpen(false);
    setMobileSearchOpen(false);
    if (!q) {
      router.push("/machines");
      return;
    }
    const upper = q.toUpperCase();
    if (upper.startsWith("INC-")) {
      router.push(`/incidents?q=${encodeURIComponent(q)}`);
    } else if (upper.startsWith("WO-")) {
      router.push(`/work-orders?q=${encodeURIComponent(q)}`);
    } else if (results) {
      if (results.machines.length === 1 && results.incidents.length === 0 && results.workOrders.length === 0) {
        router.push(`/machines/${results.machines[0].id}`);
        return;
      }
      if (results.incidents.length > 0 && results.machines.length === 0) {
        router.push(`/incidents?q=${encodeURIComponent(q)}`);
        return;
      }
      if (results.workOrders.length > 0 && results.machines.length === 0) {
        router.push(`/work-orders?q=${encodeURIComponent(q)}`);
        return;
      }
      router.push(`/machines?q=${encodeURIComponent(q)}`);
    } else {
      router.push(`/machines?q=${encodeURIComponent(q)}`);
    }
  }

  function handleGlobalSearch(e: React.FormEvent) {
    e.preventDefault();
    navigateFromSearch(searchQuery);
  }

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const totalMatches =
    (results?.machines.length ?? 0) +
    (results?.incidents.length ?? 0) +
    (results?.workOrders.length ?? 0);

  return (
    <div className="min-h-screen bg-[#F5F6F4] text-[#171A1D]">
      {/* Desktop / Laptop Fixed Left Sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-[#171A1D] text-[#E8ECEF] lg:flex">
        <div className="flex h-14 items-center border-b border-white/10 px-4">
          <Link href="/" prefetch className="min-w-0">
            <LinePulseLogo size="md" theme="dark" subtitle={organizationName} />
          </Link>
        </div>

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
                      prefetch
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
                      prefetch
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
                        <span className="rounded-full bg-[#F28B35] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#171A1D]">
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
          <Link
            href="/profile"
            prefetch
            className="block rounded-md p-1.5 transition-colors hover:bg-white/5"
          >
            <div className="truncate text-xs font-medium text-white">
              {userFullName || userEmail}
            </div>
            <div className="truncate text-[11px] text-[#8A95A0] mb-2">
              {userEmail}
            </div>
            <RoleBadge role={role} />
          </Link>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Compact Top Bar */}
        <header className="no-print sticky top-0 z-20 border-b border-[#D8DDE2] bg-white">
          <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-4 lg:px-6">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[#D8DDE2] text-[#20272D] hover:bg-[#E8ECEF] lg:hidden cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>

              <Link href="/dashboard" prefetch className="lg:hidden shrink-0">
                <LinePulseLogo size="sm" />
              </Link>

              {/* Desktop / Tablet Instant Search with Real Search Button */}
              <div ref={searchBoxRef} className="relative hidden sm:block flex-1 max-w-md">
                <form
                  onSubmit={handleGlobalSearch}
                  className="flex items-center overflow-hidden rounded-md border border-[#D8DDE2] bg-[#F5F6F4] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#F28B35]"
                >
                  <Search className="ml-2.5 h-3.5 w-3.5 shrink-0 text-[#7B8591]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onFocus={() => {
                      if (results) setDropdownOpen(true);
                    }}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search machines, INC-, WO-..."
                    aria-label="Global search"
                    className="h-8 w-full bg-transparent px-2.5 text-sm sm:text-xs text-[#171A1D] placeholder:text-[#7B8591] focus:outline-none"
                  />
                  {searching ? (
                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin text-[#5C6670] shrink-0" />
                  ) : null}
                  <button
                    type="submit"
                    className="h-8 shrink-0 border-l border-[#D8DDE2] bg-[#E8ECEF] px-3 text-xs font-semibold text-[#20272D] hover:bg-[#dce2e6] cursor-pointer"
                  >
                    Search
                  </button>
                </form>

                {dropdownOpen && results ? (
                  <SearchDropdown
                    results={results}
                    totalMatches={totalMatches}
                    onSelect={() => setDropdownOpen(false)}
                    onViewAll={() => navigateFromSearch(searchQuery)}
                  />
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#D8DDE2] bg-white text-[#20272D] hover:bg-[#E8ECEF] sm:hidden cursor-pointer"
                aria-label="Toggle search"
              >
                <Search className="h-4 w-4" />
              </button>

              <Link
                href="/incidents?new=1"
                prefetch
                className="inline-flex h-10 sm:h-8 items-center gap-1.5 rounded-md bg-[#F28B35] px-3 text-xs font-semibold text-[#171A1D] hover:bg-[#e17b24] transition-colors"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Report Breakdown</span>
                <span className="sm:hidden">Report</span>
              </Link>

              <Link
                href="/scan"
                prefetch
                className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-md border border-[#D8DDE2] bg-white px-2.5 text-xs font-medium text-[#20272D] hover:bg-[#E8ECEF] transition-colors"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>Scan</span>
              </Link>

              <Link
                href="/notifications"
                prefetch
                className="relative inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-md border border-[#D8DDE2] bg-white text-[#20272D] hover:bg-[#E8ECEF] transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D84D4D] px-1 font-mono text-[10px] font-bold text-white">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                ) : null}
              </Link>
            </div>
          </div>

          {/* Mobile Expandable Search Bar (Android & iOS friendly 16px input) */}
          {mobileSearchOpen ? (
            <div className="border-t border-[#ECEEE9] bg-white px-3 py-2.5 sm:hidden">
              <form onSubmit={handleGlobalSearch} className="flex gap-2">
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search machine, INC-, WO-..."
                  aria-label="Mobile search"
                  className="h-10 flex-1 rounded-md border border-[#D8DDE2] bg-[#F5F6F4] px-3 text-base text-[#171A1D] placeholder:text-[#7B8591] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F28B35]"
                />
                <button
                  type="submit"
                  className="h-10 rounded-md bg-[#20272D] px-4 text-xs font-semibold text-white cursor-pointer"
                >
                  Search
                </button>
              </form>
              {results && searchQuery.trim() ? (
                <div className="mt-2">
                  <SearchDropdown
                    results={results}
                    totalMatches={totalMatches}
                    inline
                    onSelect={() => setMobileSearchOpen(false)}
                    onViewAll={() => navigateFromSearch(searchQuery)}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 py-5 pb-28 lg:px-6 lg:py-6 lg:pb-8">
          <div className="mx-auto max-w-[1440px]">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Navigation (Android & iOS safe-area aware) */}
      <nav
        aria-label="Mobile quick navigation"
        className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#D8DDE2] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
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
              prefetch
              className={cn(
                "flex min-h-[54px] flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium",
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
              <LinePulseLogo size="sm" theme="dark" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1.5 text-[#9AA4AE] hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
              <div className="px-2">
                <div className="text-xs font-medium text-white">{userFullName}</div>
                <div className="text-[11px] text-[#9AA4AE] mb-2">
                  {organizationName}
                </div>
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
                        prefetch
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
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SearchDropdown({
  results,
  totalMatches,
  inline = false,
  onSelect,
  onViewAll,
}: {
  results: SearchResults;
  totalMatches: number;
  inline?: boolean;
  onSelect: () => void;
  onViewAll: () => void;
}) {
  return (
    <div
      className={cn(
        "rounded-md border border-[#D8DDE2] bg-white shadow-lg overflow-hidden z-50",
        inline ? "w-full max-h-72 overflow-y-auto" : "absolute left-0 right-0 top-10 max-h-96 overflow-y-auto"
      )}
    >
      {totalMatches === 0 ? (
        <div className="px-4 py-4 text-xs text-[#5C6670]">
          No matching machines, incidents, or work orders found.
        </div>
      ) : (
        <div className="divide-y divide-[#ECEEE9]">
          {results.machines.length > 0 ? (
            <div className="p-2">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#7B8591]">
                Machines
              </div>
              {results.machines.map((m) => (
                <Link
                  key={m.id}
                  href={`/machines/${m.id}`}
                  onClick={onSelect}
                  className="flex items-center justify-between rounded px-2 py-1.5 text-xs hover:bg-[#F5F6F4]"
                >
                  <span className="truncate font-medium text-[#171A1D]">
                    <span className="font-mono font-bold mr-1.5">{m.machine_code}</span>
                    {m.name}
                  </span>
                  <span className="ml-2 shrink-0 text-[11px] text-[#5C6670]">
                    {m.factory_location}
                  </span>
                </Link>
              ))}
            </div>
          ) : null}

          {results.incidents.length > 0 ? (
            <div className="p-2">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#7B8591]">
                Incidents
              </div>
              {results.incidents.map((inc) => (
                <Link
                  key={inc.id}
                  href={`/incidents/${inc.id}`}
                  onClick={onSelect}
                  className="flex items-center justify-between rounded px-2 py-1.5 text-xs hover:bg-[#F5F6F4]"
                >
                  <span className="truncate font-medium text-[#171A1D]">
                    <span className="font-mono font-bold mr-1.5">{inc.incident_code}</span>
                    {inc.title}
                  </span>
                  <span className="ml-2 shrink-0 text-[11px] uppercase text-[#5C6670]">
                    {inc.status.replace("_", " ")}
                  </span>
                </Link>
              ))}
            </div>
          ) : null}

          {results.workOrders.length > 0 ? (
            <div className="p-2">
              <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#7B8591]">
                Work Orders
              </div>
              {results.workOrders.map((wo) => (
                <Link
                  key={wo.id}
                  href={`/work-orders?q=${encodeURIComponent(wo.work_order_number)}`}
                  onClick={onSelect}
                  className="flex items-center justify-between rounded px-2 py-1.5 text-xs hover:bg-[#F5F6F4]"
                >
                  <span className="truncate font-medium text-[#171A1D]">
                    <span className="font-mono font-bold mr-1.5">{wo.work_order_number}</span>
                    {wo.title}
                  </span>
                  <span className="ml-2 shrink-0 text-[11px] uppercase text-[#5C6670]">
                    {wo.status.replace("_", " ")}
                  </span>
                </Link>
              ))}
            </div>
          ) : null}

          <button
            type="button"
            onClick={onViewAll}
            className="w-full bg-[#F5F6F4] px-3 py-2 text-left text-xs font-semibold text-[#20272D] hover:bg-[#E8ECEF] cursor-pointer"
          >
            View all filtered results →
          </button>
        </div>
      )}
    </div>
  );
}
