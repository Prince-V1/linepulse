import { requireRole } from "@/lib/auth/context";
import { PageHeader } from "@/components/layout/page-header";
import { SettingsClient } from "@/components/settings/settings-client";

export default async function SettingsPage() {
  const ctx = await requireRole(["owner", "supervisor"]);

  const settings = ctx.settings ?? {
    id: "",
    organization_id: ctx.organizationId,
    hourly_downtime_loss_rate: 450,
    currency_code: "USD",
    default_maintenance_interval_days: 30,
    critical_alert_auto_notify: true,
    allow_operator_qr_report: true,
    email_notifications_enabled: false,
    whatsapp_notifications_enabled: false,
    created_at: "",
    updated_at: "",
  };

  return (
    <div>
      <PageHeader
        title="Factory Settings"
        description={`Operational cost parameters and notification routing for ${ctx.organization.name}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Settings" },
        ]}
      />
      <SettingsClient initialSettings={settings} role={ctx.role} />
    </div>
  );
}
