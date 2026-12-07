"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Activity, Factory } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function OnboardingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [orgName, setOrgName] = useState(searchParams.get("org") || "");
  const [industry, setIndustry] = useState(
    searchParams.get("industry") || "Discrete Manufacturing"
  );
  const [inviteToken, setInviteToken] = useState(searchParams.get("invite") || "");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("organization_members")
      .select("id")
      .eq("is_active", true)
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          router.replace("/dashboard");
        }
      });
  }, [router]);

  async function handleCreateOrg(e: React.FormEvent) {
    e.preventDefault();
    if (orgName.trim().length < 2) {
      toast.error("Organization name must be at least 2 characters");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("create_organization_workspace", {
        p_org_name: orgName.trim(),
        p_industry: industry,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Workspace created");
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleAcceptInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteToken.trim()) {
      toast.error("Enter an invitation token");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("accept_organization_invitation", {
        p_invite_token: inviteToken.trim(),
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Joined factory workspace");
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F6F4] flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-lg space-y-6">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded bg-[#171A1D] text-[#F28B35]">
            <Activity className="h-4.5 w-4.5" />
          </div>
          <span className="text-base font-bold text-[#171A1D]">
            LinePulse Workspace Setup
          </span>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Factory className="h-4 w-4 text-[#F28B35]" />
              Complete Factory Onboarding
            </CardTitle>
            <CardDescription>
              Create a new manufacturing organization or join an existing plant via invite token.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleCreateOrg} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="orgName">New Organization Name</Label>
                <Input
                  id="orgName"
                  placeholder="Acme Precision Plant"
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="industry">Industry</Label>
                <Select
                  id="industry"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                >
                  <option value="Discrete Manufacturing">Discrete Manufacturing</option>
                  <option value="Automotive & Tier-1">Automotive & Tier-1</option>
                  <option value="Packaging & Bottling">Packaging & Bottling</option>
                  <option value="Food & Beverage Processing">Food & Beverage Processing</option>
                  <option value="Electronics Assembly">Electronics Assembly</option>
                </Select>
              </div>
              <Button type="submit" variant="accent" className="w-full" disabled={loading}>
                {loading ? "Setting up..." : "Create Factory Workspace"}
              </Button>
            </form>

            <div className="border-t border-[#D8DDE2] pt-4">
              <form onSubmit={handleAcceptInvite} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="inviteToken">Or Join With Invite Token</Label>
                  <Input
                    id="inviteToken"
                    placeholder="Paste invite token from your administrator"
                    value={inviteToken}
                    onChange={(e) => setInviteToken(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="outline" className="w-full" disabled={loading}>
                  Accept Invitation
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F6F4] text-sm text-[#5C6670]">
          Loading onboarding...
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
