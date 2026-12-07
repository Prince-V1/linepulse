"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { createClient, getSupabasePublicKey } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";

interface GoogleOAuthButtonProps {
  nextPath?: string;
  inviteToken?: string;
  label?: string;
}

export function GoogleOAuthButton({
  nextPath = "/dashboard",
  inviteToken = "",
  label = "Continue with Google",
}: GoogleOAuthButtonProps) {
  const [loading, setLoading] = useState(false);
  const [providerEnabled, setProviderEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!supabaseUrl) return;

    fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: getSupabasePublicKey() },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((settings: { external?: { google?: boolean } } | null) => {
        if (active && settings?.external?.google === true) {
          setProviderEnabled(true);
        }
      })
      .catch(() => {
        // Keep hidden if auth settings cannot be verified
      });

    return () => {
      active = false;
    };
  }, []);

  if (!providerEnabled) {
    return null;
  }

  async function handleGoogleSignIn() {
    setLoading(true);
    try {
      const supabase = createClient();
      const callbackParams = new URLSearchParams();
      if (nextPath) callbackParams.set("next", nextPath);
      if (inviteToken) callbackParams.set("invite", inviteToken);

      const redirectTo = `${window.location.origin}/auth/callback?${callbackParams.toString()}`;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) {
        toast.error(error.message);
        setLoading(false);
        return;
      }

      if (data?.url) {
        window.location.assign(data.url);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to initiate Google sign-in"
      );
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-[#7B8591]">
        <span className="h-px flex-1 bg-[#E8ECEF]" />
        <span>or</span>
        <span className="h-px flex-1 bg-[#E8ECEF]" />
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full h-10 font-medium transition-all duration-150"
        onClick={handleGoogleSignIn}
        disabled={loading}
      >
        <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        <span>{loading ? "Redirecting to Google..." : label}</span>
      </Button>
    </div>
  );
}
