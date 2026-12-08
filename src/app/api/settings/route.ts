import {
  apiError,
  apiOk,
  parseJsonBody,
  recordAuditLog,
  requireApiAuth,
} from "@/lib/api/handler";
import { organizationSettingsSchema } from "@/lib/validation/schemas";

export async function PATCH(request: Request) {
  const auth = await requireApiAuth(request, {
    roles: ["owner"],
    rateLimitBucket: "settings:update",
    maxRequests: 20,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, organizationSettingsSchema);
  if (!parsed.ok) return parsed.response;

  const { data: updated, error } = await auth.supabase
    .from("organization_settings")
    .update(parsed.data)
    .eq("organization_id", auth.ctx.organizationId)
    .select("*")
    .single();

  if (error) return apiError(error.message, 400);

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action: "organization_settings.updated",
    entityType: "organization_settings",
    entityId: updated.id,
    metadata: parsed.data,
  });

  return apiOk({ settings: updated });
}
