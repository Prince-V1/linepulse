import {
  apiError,
  apiOk,
  parseJsonBody,
  requireApiAuth,
} from "@/lib/api/handler";
import { profileUpdateSchema } from "@/lib/validation/schemas";

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(request, {
    rateLimitBucket: "profile:update",
    maxRequests: 20,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, profileUpdateSchema);
  if (!parsed.ok) return parsed.response;

  const { data: updated, error } = await auth.supabase
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      phone: parsed.data.phone || null,
      job_title: parsed.data.job_title || null,
    })
    .eq("id", auth.ctx.userId)
    .select("*")
    .single();

  if (error) return apiError(error.message, 400);
  return apiOk({ profile: updated });
}
