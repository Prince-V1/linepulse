"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Activity, AlertCircle, CheckCircle2, Factory } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { registerSchema } from "@/lib/validation/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GoogleOAuthButton } from "@/components/auth/google-oauth-button";

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("invite") ?? "";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [industry, setIndustry] = useState("Discrete Manufacturing");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = registerSchema.safeParse({
      fullName,
      email,
      password,
      organizationName: inviteToken ? undefined : organizationName,
      industry,
      inviteToken: inviteToken || undefined,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Check your form fields");
      return;
    }

    if (!inviteToken && (!organizationName || organizationName.trim().length < 2)) {
      setErrorMsg("Factory / organization name is required");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const nextAfterConfirm = inviteToken
        ? `/onboarding?invite=${encodeURIComponent(inviteToken)}`
        : `/onboarding?org=${encodeURIComponent(organizationName.trim())}&industry=${encodeURIComponent(industry)}`;

      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          data: {
            full_name: parsed.data.fullName,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextAfterConfirm)}`,
        },
      });

      if (error) {
        setErrorMsg(error.message);
        toast.error(error.message);
        return;
      }

      // If email confirmation is disabled, session is immediately available
      if (data.session) {
        if (inviteToken) {
          const { error: invErr } = await supabase.rpc(
            "accept_organization_invitation",
            { p_invite_token: inviteToken }
          );
          if (invErr) {
            setErrorMsg(invErr.message);
            toast.error(invErr.message);
            return;
          }
        } else {
          const { error: wsErr } = await supabase.rpc(
            "create_organization_workspace",
            {
              p_org_name: organizationName.trim(),
              p_industry: industry,
              p_full_name: parsed.data.fullName,
              p_job_title: "Factory Owner",
            }
          );
          if (wsErr) {
            setErrorMsg(wsErr.message);
            toast.error(wsErr.message);
            return;
          }
        }
        toast.success("Factory workspace ready!");
        router.push("/dashboard");
        router.refresh();
      } else {
        setPendingConfirmation(true);
        toast.success("Check your email to confirm your account");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F6F4] flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-[#171A1D] text-[#F28B35]">
              <Activity className="h-4.5 w-4.5" />
            </div>
            <span className="text-base font-bold text-[#171A1D]">LinePulse</span>
          </Link>
          <Link
            href="/login"
            className="text-xs font-semibold text-[#20272D] hover:text-[#F28B35]"
          >
            Sign In →
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Factory className="h-4 w-4 text-[#F28B35]" />
              {inviteToken
                ? "Accept Team Invitation"
                : "Create Factory Workspace"}
            </CardTitle>
            <CardDescription>
              {inviteToken
                ? "Create your account using the invited email address to join your factory."
                : "Register your manufacturing organization and administrator account."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pendingConfirmation ? (
              <div className="space-y-4 py-2">
                <div className="flex items-start gap-2.5 rounded-md border border-[#23845B]/35 bg-[#23845B]/10 p-3.5 text-xs text-[#196344]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-semibold">Confirmation email sent</div>
                    <p className="mt-1">
                      Open the verification link sent to <strong>{email}</strong> to
                      activate your account and enter your LinePulse workspace.
                    </p>
                  </div>
                </div>
                <Button asChild variant="outline" className="w-full">
                  <Link href="/login">Return to Sign In</Link>
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMsg ? (
                  <div className="flex items-start gap-2 rounded-md border border-[#D84D4D]/40 bg-[#D84D4D]/10 p-3 text-xs text-[#A42828]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    placeholder="Jordan Alvarez"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email">Work Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="jordan@plant.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password">Password (min 8 characters)</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                  />
                </div>

                {!inviteToken ? (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="organizationName">
                        Factory / Organization Name
                      </Label>
                      <Input
                        id="organizationName"
                        placeholder="Midwest Precision Machining"
                        value={organizationName}
                        onChange={(e) => setOrganizationName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="industry">Manufacturing Sector</Label>
                      <Select
                        id="industry"
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                      >
                        <option value="Discrete Manufacturing">
                          Discrete Manufacturing
                        </option>
                        <option value="Automotive & Tier-1">
                          Automotive & Tier-1
                        </option>
                        <option value="Packaging & Bottling">
                          Packaging & Bottling
                        </option>
                        <option value="Food & Beverage Processing">
                          Food & Beverage Processing
                        </option>
                        <option value="Electronics Assembly">
                          Electronics Assembly
                        </option>
                        <option value="Metal Fabrication">
                          Metal Fabrication
                        </option>
                      </Select>
                    </div>
                  </>
                ) : null}

                <Button type="submit" variant="accent" className="w-full" disabled={loading}>
                  {loading
                    ? "Provisioning workspace..."
                    : inviteToken
                      ? "Join Factory Workspace"
                      : "Create Factory Workspace"}
                </Button>

                <div className="my-3 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#7B8591]">
                  <span className="h-px flex-1 bg-[#E8ECEF]" />
                  <span>or</span>
                  <span className="h-px flex-1 bg-[#E8ECEF]" />
                </div>

                <GoogleOAuthButton
                  nextPath="/dashboard"
                  inviteToken={inviteToken}
                  label={
                    inviteToken
                      ? "Accept Invite with Google"
                      : "Continue with Google"
                  }
                />
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F6F4] text-sm text-[#5C6670]">
          Loading registration...
        </div>
      }
    >
      <RegisterFormContent />
    </Suspense>
  );
}
