import { z } from "zod";
import {
  apiError,
  apiOk,
  parseJsonBody,
  recordAuditLog,
  requireApiAuth,
} from "@/lib/api/handler";

const deptSchema = z.object({
  name: z.string().trim().min(2).max(100),
  code: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[A-Za-z0-9\-_]+$/),
  description: z.string().trim().max(300).optional().default(""),
});

export async function POST(request: Request) {
  const auth = await requireApiAuth(request, {
    roles: ["owner"],
    rateLimitBucket: "admin:dept",
    maxRequests: 20,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, deptSchema);
  if (!parsed.ok) return parsed.response;

  const { data: created, error } = await auth.supabase
    .from("departments")
    .insert({
      organization_id: auth.ctx.organizationId,
      name: parsed.data.name,
      code: parsed.data.code.toUpperCase(),
      description: parsed.data.description,
    })
    .select("*")
    .single();

  if (error) return apiError(error.message, 400);

  await recordAuditLog(auth.supabase, {
    organizationId: auth.ctx.organizationId,
    actorId: auth.ctx.userId,
    action: "department.created",
    entityType: "department",
    entityId: created.id,
    metadata: { name: created.name, code: created.code },
  });

  return apiOk({ department: created }, 201);
}
