import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ZodSchema } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getAuthContext, type AuthContext } from "@/lib/auth/context";
import { checkRateLimit } from "@/lib/rate-limit";
import { uuidSchema } from "@/lib/validation/schemas";
import type { Organization, UserRole } from "@/types/database";

export type AuthenticatedApiContext = AuthContext & {
  organizationId: string;
  role: UserRole;
  organization: Organization;
};

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function apiOk<T>(payload: T, status = 200) {
  return NextResponse.json(payload, { status });
}

/**
 * Verifies same-origin for browser state-changing requests when an Origin header is supplied.
 */
export function verifySameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    const originUrl = new URL(origin);
    return originUrl.host === host;
  } catch {
    return false;
  }
}

export async function requireApiAuth(
  request: Request,
  options?: {
    roles?: UserRole[];
    rateLimitBucket?: string;
    maxRequests?: number;
    windowMs?: number;
    checkOrigin?: boolean;
  }
): Promise<
  | { ok: true; ctx: AuthenticatedApiContext; supabase: SupabaseClient }
  | { ok: false; response: NextResponse }
> {
  if (options?.checkOrigin !== false && request.method !== "GET") {
    if (!verifySameOrigin(request)) {
      return { ok: false, response: apiError("Cross-origin request rejected", 403) };
    }
  }

  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role || !ctx.organization) {
    return { ok: false, response: apiError("Unauthorized", 401) };
  }

  if (options?.roles && !options.roles.includes(ctx.role)) {
    return {
      ok: false,
      response: apiError("Insufficient role permissions for this operation", 403),
    };
  }

  if (options?.rateLimitBucket) {
    const rl = checkRateLimit(
      `${options.rateLimitBucket}:${ctx.userId}`,
      options.maxRequests ?? 30,
      options.windowMs ?? 60_000
    );
    if (!rl.allowed) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Rate limit exceeded. Try again shortly." },
          {
            status: 429,
            headers: { "Retry-After": String(rl.retryAfterSeconds) },
          }
        ),
      };
    }
  }

  const supabase = await createClient();
  return {
    ok: true,
    ctx: ctx as AuthenticatedApiContext,
    supabase,
  };
}

export async function parseJsonBody<T>(
  request: Request,
  schema: ZodSchema<T>
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      response: apiError(
        parsed.error.issues[0]?.message ?? "Invalid request payload",
        400
      ),
    };
  }
  return { ok: true, data: parsed.data };
}

export function validateUuid(
  value: string,
  label = "resource ID"
): { ok: true; id: string } | { ok: false; response: NextResponse } {
  const res = uuidSchema.safeParse(value);
  if (!res.success) {
    return { ok: false, response: apiError(`Invalid ${label}`, 400) };
  }
  return { ok: true, id: res.data };
}

export async function recordAuditLog(
  supabase: SupabaseClient,
  params: {
    organizationId: string;
    actorId: string;
    action: string;
    entityType: string;
    entityId?: string | null;
    metadata?: Record<string, unknown>;
  }
) {
  await supabase.from("audit_logs").insert({
    organization_id: params.organizationId,
    actor_id: params.actorId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? null,
    metadata: params.metadata ?? {},
  });
}
