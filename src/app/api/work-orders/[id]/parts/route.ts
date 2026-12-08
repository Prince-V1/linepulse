import {
  apiError,
  apiOk,
  parseJsonBody,
  requireApiAuth,
  validateUuid,
} from "@/lib/api/handler";
import { workOrderPartSchema } from "@/lib/validation/schemas";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const idCheck = validateUuid(id, "work order ID");
  if (!idCheck.ok) return idCheck.response;

  const auth = await requireApiAuth(request, {
    roles: ["owner", "supervisor", "technician"],
    rateLimitBucket: "work-orders:parts",
    maxRequests: 40,
  });
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(request, workOrderPartSchema);
  if (!parsed.ok) return parsed.response;

  const { data: wo } = await auth.supabase
    .from("work_orders")
    .select("id")
    .eq("id", idCheck.id)
    .eq("organization_id", auth.ctx.organizationId)
    .maybeSingle();

  if (!wo) return apiError("Work order not found", 404);

  const v = parsed.data;
  const { data: part, error } = await auth.supabase
    .from("work_order_parts")
    .insert({
      organization_id: auth.ctx.organizationId,
      work_order_id: idCheck.id,
      part_name: v.part_name,
      part_number: v.part_number,
      quantity: v.quantity,
      unit_cost: v.unit_cost,
      notes: v.notes,
      added_by: auth.ctx.userId,
    })
    .select("*")
    .single();

  if (error) return apiError(error.message, 400);
  return apiOk({ part }, 201);
}
