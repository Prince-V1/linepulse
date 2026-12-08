import { z } from "zod";
import {
  apiError,
  apiOk,
  parseJsonBody,
  requireApiAuth,
} from "@/lib/api/handler";

const patchSchema = z.object({
  id: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(request, {
    rateLimitBucket: "notifications:read",
    maxRequests: 60,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, patchSchema);
  if (!parsed.ok) return parsed.response;

  const nowIso = new Date().toISOString();

  if (parsed.data.markAll) {
    const { error } = await auth.supabase
      .from("notifications")
      .update({ is_read: true, read_at: nowIso })
      .eq("organization_id", auth.ctx.organizationId)
      .eq("user_id", auth.ctx.userId)
      .eq("is_read", false);

    if (error) return apiError(error.message, 400);
    return apiOk({ ok: true });
  }

  if (parsed.data.id) {
    const { error } = await auth.supabase
      .from("notifications")
      .update({ is_read: true, read_at: nowIso })
      .eq("id", parsed.data.id)
      .eq("organization_id", auth.ctx.organizationId)
      .eq("user_id", auth.ctx.userId);

    if (error) return apiError(error.message, 400);
    return apiOk({ ok: true });
  }

  return apiError("Provide id or markAll", 400);
}
