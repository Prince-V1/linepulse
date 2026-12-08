"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Check, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/layout/empty-state";
import { AlertsClearedIllustration } from "@/components/illustrations/factory-vectors";
import { formatRelativeTime } from "@/lib/utils";
import type { NotificationItem } from "@/types/database";

export function NotificationsClient({
  initialItems,
}: {
  initialItems: NotificationItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>(initialItems);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [busy, setBusy] = useState(false);

  const visible =
    filter === "unread" ? items.filter((n) => !n.is_read) : items;
  const unreadCount = items.filter((n) => !n.is_read).length;

  async function markOneRead(id: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) return;
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    setBusy(true);
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (!res.ok) {
        toast.error("Failed to mark notifications as read");
        return;
      }
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      toast.success("All notifications marked as read");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-md border border-[#D8DDE2] bg-white p-0.5">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              filter === "all" ? "bg-[#20272D] text-white" : "text-[#5C6670]"
            }`}
          >
            All ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("unread")}
            className={`rounded px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              filter === "unread" ? "bg-[#20272D] text-white" : "text-[#5C6670]"
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={busy || unreadCount === 0}
          onClick={markAllRead}
        >
          <CheckCheck className="h-3.5 w-3.5" />
          Mark All Read
        </Button>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          illustration={<AlertsClearedIllustration />}
          title="No notifications"
          description="You are caught up on breakdowns, work order dispatches, and maintenance reminders."
        />
      ) : (
        <Card>
          <CardContent className="divide-y divide-[#ECEEE9] p-0">
            {visible.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                  n.is_read ? "bg-white" : "bg-[#F28B35]/5"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {!n.is_read ? <Badge variant="accent">Unread</Badge> : null}
                    <span className="text-sm font-semibold text-[#171A1D]">
                      {n.title}
                    </span>
                    <span className="text-[11px] text-[#5C6670]" suppressHydrationWarning>
                      {formatRelativeTime(n.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-[#424B54]">{n.message}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {n.action_url ? (
                    <Button asChild size="sm" variant="secondary">
                      <Link href={n.action_url}>Open</Link>
                    </Button>
                  ) : null}
                  {!n.is_read ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => markOneRead(n.id)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Read
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
