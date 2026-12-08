import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    return supabaseResponse;
  }

  const pathname = request.nextUrl.pathname;
  if (pathname === "/api/health" || pathname.startsWith("/_next/")) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
        if (headers) {
          Object.entries(headers).forEach(([k, v]) =>
            supabaseResponse.headers.set(k, v)
          );
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();

  // Transparently provision a server-verified workspace session when no login page exists
  if (!data?.claims) {
    const wsEmail = process.env.LINEPULSE_WORKSPACE_EMAIL;
    const wsPassword = process.env.LINEPULSE_WORKSPACE_PASSWORD;
    if (wsEmail && wsPassword) {
      await supabase.auth.signInWithPassword({
        email: wsEmail,
        password: wsPassword,
      });
    }
  }

  return supabaseResponse;
}
