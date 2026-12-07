import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireAuthContext } from "@/lib/auth/context";
import { AppShell } from "@/components/layout/app-shell";

export default async function ProtectedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAuthContext();
  if (!ctx) {
    redirect("/login");
  }

  const supabase = await createClient();
  const { count: unreadCount } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("organization_id", ctx.organizationId)
    .eq("user_id", ctx.userId)
    .eq("is_read", false);

  return (
    <AppShell
      userFullName={ctx.profile?.full_name || ctx.email}
      userEmail={ctx.email}
      role={ctx.role}
      organizationName={ctx.organization.name}
      isDemo={ctx.organization.is_demo}
      unreadNotifications={unreadCount ?? 0}
    >
      {children}
    </AppShell>
  );
}
