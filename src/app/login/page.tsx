"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Activity, AlertCircle, Lock, Shield } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validation/schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GoogleOAuthButton } from "@/components/auth/google-oauth-button";

const DEMO_ACCOUNTS = [
  {
    label: "Factory Owner",
    name: "Marcus Vance",
    email: "owner.demo@linepulse.app",
    password: "LinePulseDemo!2026",
    desc: "Full plant control, team roles, settings & analytics",
  },
  {
    label: "Production Supervisor",
    name: "Elena Rostova",
    email: "supervisor.demo@linepulse.app",
    password: "LinePulseDemo!2026",
    desc: "Assign technicians, manage incidents & schedules",
  },
  {
    label: "Maintenance Technician",
    name: "Devon Brooks",
    email: "tech.demo@linepulse.app",
    password: "LinePulseDemo!2026",
    desc: "Accept work orders, log parts & complete repairs",
  },
  {
    label: "Machine Operator",
    name: "Priya Nair",
    email: "operator.demo@linepulse.app",
    password: "LinePulseDemo!2026",
    desc: "Scan QR labels, report breakdowns & track status",
  },
];

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";
  const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoadingEmail, setDemoLoadingEmail] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function signInWithCredentials(targetEmail: string, targetPassword: string) {
    setErrorMsg(null);
    const parsed = loginSchema.safeParse({
      email: targetEmail,
      password: targetPassword,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Invalid credentials");
      return;
    }

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      setErrorMsg(error.message);
      toast.error(error.message);
      return;
    }

    toast.success("Signed in to LinePulse");
    router.push(safeNext);
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await signInWithCredentials(email, password);
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(account: (typeof DEMO_ACCOUNTS)[number]) {
    setDemoLoadingEmail(account.email);
    try {
      await signInWithCredentials(account.email, account.password);
    } finally {
      setDemoLoadingEmail(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F6F4] flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded bg-[#171A1D] text-[#F28B35]">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-bold text-[#171A1D]">LinePulse</div>
              <div className="text-[11px] text-[#5C6670]">
                Every Machine. Every Minute. Under Control.
              </div>
            </div>
          </Link>
          <Link
            href="/register"
            className="text-xs font-semibold text-[#20272D] hover:text-[#F28B35]"
          >
            Create Factory Account →
          </Link>
        </div>

        <div className="grid gap-6 md:grid-cols-12">
          {/* Standard Login Card */}
          <Card className="md:col-span-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock className="h-4 w-4 text-[#F28B35]" />
                Sign In to Your Factory
              </CardTitle>
              <CardDescription>
                Authenticate with your LinePulse work email and password.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {errorMsg ? (
                <div className="mb-4 flex items-start gap-2 rounded-md border border-[#D84D4D]/40 bg-[#D84D4D]/10 p-3 text-xs text-[#A42828]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Work Email</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <Link
                      href="/forgot-password"
                      className="text-xs text-[#5C6670] hover:text-[#171A1D] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={loading || demoLoadingEmail !== null}
                >
                  {loading ? "Signing in..." : "Sign In"}
                </Button>
              </form>

              <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#7B8591]">
                <span className="h-px flex-1 bg-[#E8ECEF]" />
                <span>or</span>
                <span className="h-px flex-1 bg-[#E8ECEF]" />
              </div>

              <GoogleOAuthButton nextPath={safeNext} label="Sign in with Google" />

              <div className="mt-5 border-t border-[#ECEEE9] pt-4 text-center text-xs text-[#5C6670]">
                New manufacturing site?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-[#171A1D] hover:text-[#F28B35] hover:underline"
                >
                  Register organization
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Clearly Labelled Demo Environment Card */}
          <Card className="md:col-span-6 border-[#D8DDE2] bg-white">
            <CardHeader className="bg-[#171A1D] text-white rounded-t-md">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm text-white">
                  <Shield className="h-4 w-4 text-[#F28B35]" />
                  Demo Plant Environment
                </CardTitle>
                <span className="rounded bg-[#F28B35]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F28B35]">
                  Fictional Sample Data
                </span>
              </div>
              <CardDescription className="text-[#B6BFC8]">
                Explore Apex Precision Manufacturing using real Supabase role accounts.
                Demo accounts share sample plant records only.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 pt-4">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  disabled={loading || demoLoadingEmail !== null}
                  onClick={() => handleDemoLogin(acct)}
                  className="flex w-full items-center justify-between gap-3 rounded-md border border-[#D8DDE2] bg-[#F5F6F4] p-3 text-left transition-colors hover:border-[#F28B35] hover:bg-white disabled:opacity-60 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#171A1D]">
                        {acct.label}
                      </span>
                      <span className="text-[11px] text-[#5C6670]">
                        ({acct.name})
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#5C6670]">
                      {acct.desc}
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-[#20272D] px-2.5 py-1 text-[11px] font-semibold text-white">
                    {demoLoadingEmail === acct.email ? "Loading..." : "Enter"}
                  </span>
                </button>
              ))}
              <p className="pt-1 text-[11px] text-[#5C6670]">
                Demo tenant is isolated from all user-created organizations via PostgreSQL Row Level Security.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F6F4] text-sm text-[#5C6670]">
          Loading sign-in...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
