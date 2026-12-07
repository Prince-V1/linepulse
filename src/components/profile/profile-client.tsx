"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RoleBadge } from "@/components/ui/status-badge";
import type { Profile, UserRole } from "@/types/database";

export function ProfileClient({
  profile,
  email,
  role,
  organizationName,
  employeeCode,
}: {
  profile: Profile | null;
  email: string;
  role: UserRole;
  organizationName: string;
  employeeCode: string | null;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [jobTitle, setJobTitle] = useState(profile?.job_title || "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          phone,
          job_title: jobTitle,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Update failed");
        return;
      }
      toast.success("Profile updated");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid max-w-4xl gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-4 w-4 text-[#F28B35]" />
            Workspace Identity
          </CardTitle>
          <CardDescription>Verified organization membership</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex justify-between border-b border-[#ECEEE9] pb-2">
            <span className="text-[#5C6670]">Organization</span>
            <span className="font-semibold text-[#171A1D]">
              {organizationName}
            </span>
          </div>
          <div className="flex justify-between border-b border-[#ECEEE9] pb-2">
            <span className="text-[#5C6670]">Email</span>
            <span className="font-mono text-[#171A1D]">{email}</span>
          </div>
          <div className="flex justify-between border-b border-[#ECEEE9] pb-2">
            <span className="text-[#5C6670]">Role</span>
            <RoleBadge role={role} />
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C6670]">Employee Code</span>
            <span className="font-mono">{employeeCode || "—"}</span>
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle>Personal Details</CardTitle>
          <CardDescription>
            Role permissions are managed exclusively by your Factory Owner.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="p-name">Full Name</Label>
              <Input
                id="p-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-title">Job Title</Label>
              <Input
                id="p-title"
                placeholder="Lead CNC Technician"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p-phone">Work Phone</Label>
              <Input
                id="p-phone"
                placeholder="+1 555-0142"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <Button type="submit" variant="accent" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
