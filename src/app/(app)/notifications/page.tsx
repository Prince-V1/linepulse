import { createClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";
import { PageHeader } from "@/components/layout/page-header";
import { NotificationsClient } from "@/components/notifications/notifications-client";
import type { NotificationItem } from "@/types/database";

export default async function NotificationsPage() {
  const ctx = await requireAuthContext();
  const supabase = await createClient();

  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("organization_id", ctx.organizationId)
    .eq("user_id", ctx.userId)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Real-time operational alerts for breakdowns, technician dispatches, and maintenance due dates."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Notifications" },
        ]}
      />
      <NotificationsClient initialItems={(data ?? []) as NotificationItem[]} />
    </div>
  );
}
