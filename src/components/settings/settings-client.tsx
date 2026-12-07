"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { OrganizationSettings, UserRole } from "@/types/database";

export function SettingsClient({
  initialSettings,
  role,
}: {
  initialSettings: OrganizationSettings;
  role: UserRole;
}) {
  const router = useRouter();
  const canEdit = role === "owner";

  const [lossRate, setLossRate] = useState(
    String(initialSettings.hourly_downtime_loss_rate)
  );
  const [currency, setCurrency] = useState(initialSettings.currency_code);
  const [defaultInterval, setDefaultInterval] = useState(
    String(initialSettings.default_maintenance_interval_days)
  );
  const [criticalNotify, setCriticalNotify] = useState(
    initialSettings.critical_alert_auto_notify
  );
  const [qrReport, setQrReport] = useState(
    initialSettings.allow_operator_qr_report
  );
  const [emailEnabled, setEmailEnabled] = useState(
    initialSettings.email_notifications_enabled
  );
  const [whatsappEnabled, setWhatsappEnabled] = useState(
    initialSettings.whatsapp_notifications_enabled
  );
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          hourly_downtime_loss_rate: Number(lossRate),
          currency_code: currency,
          default_maintenance_interval_days: Number(defaultInterval),
          critical_alert_auto_notify: criticalNotify,
          allow_operator_qr_report: qrReport,
          email_notifications_enabled: emailEnabled,
          whatsapp_notifications_enabled: whatsappEnabled,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to save settings");
        return;
      }
      toast.success("Factory operational settings saved");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Financial & Maintenance Baseline</CardTitle>
          <CardDescription>
            Used to calculate estimated downtime loss and default asset maintenance intervals.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Hourly Downtime Loss Rate</Label>
            <Input
              type="number"
              min={0}
              step="10"
              disabled={!canEdit}
              value={lossRate}
              onChange={(e) => setLossRate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Currency</Label>
            <Select
              disabled={!canEdit}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="INR">INR (₹)</option>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Default PM Interval (Days)</Label>
            <Input
              type="number"
              min={1}
              max={365}
              disabled={!canEdit}
              value={defaultInterval}
              onChange={(e) => setDefaultInterval(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notification & Shop-Floor Policy</CardTitle>
          <CardDescription>
            In-app notifications are always active. Email & WhatsApp flags prepare channel routing.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium">Critical Failure Auto-Notify</div>
              <div className="text-xs text-[#5C6670]">
                Immediately alert all active supervisors and owners on critical breakdowns.
              </div>
            </div>
            <Switch
              disabled={!canEdit}
              checked={criticalNotify}
              onCheckedChange={setCriticalNotify}
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[#ECEEE9] pt-4">
            <div>
              <div className="text-sm font-medium">Allow Operator QR Breakdown Reporting</div>
              <div className="text-xs text-[#5C6670]">
                Enables one-tap fault submission from scanned machine QR profiles.
              </div>
            </div>
            <Switch
              disabled={!canEdit}
              checked={qrReport}
              onCheckedChange={setQrReport}
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[#ECEEE9] pt-4">
            <div>
              <div className="text-sm font-medium">Email Channel Ready (Integration Hook)</div>
              <div className="text-xs text-[#5C6670]">
                Queue outbound email notification events when SMTP/Resend is connected.
              </div>
            </div>
            <Switch
              disabled={!canEdit}
              checked={emailEnabled}
              onCheckedChange={setEmailEnabled}
            />
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-[#ECEEE9] pt-4">
            <div>
              <div className="text-sm font-medium">WhatsApp Channel Ready (Integration Hook)</div>
              <div className="text-xs text-[#5C6670]">
                Queue outbound WhatsApp Business alerts when Twilio/Meta webhook is connected.
              </div>
            </div>
            <Switch
              disabled={!canEdit}
              checked={whatsappEnabled}
              onCheckedChange={setWhatsappEnabled}
            />
          </div>
        </CardContent>
      </Card>

      {canEdit ? (
        <Button type="submit" variant="accent" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Settings"}
        </Button>
      ) : (
        <p className="text-xs text-[#5C6670]">
          Read-only view. Only Factory Owners can modify organization settings.
        </p>
      )}
    </form>
  );
}
