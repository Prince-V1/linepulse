import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAuthContext, isOwner } from "@/lib/auth/context";
import { organizationSettingsSchema } from "@/lib/validation/schemas";

export async function PATCH(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId || !ctx.role) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isOwner(ctx.role)) {
    return NextResponse.json(
      { error: "Only factory owners can update organization settings" },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = organizationSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid settings" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: updated, error } = await supabase
    .from("organization_settings")
    .update(parsed.data)
    .eq("organization_id", ctx.organizationId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  await supabase.from("audit_logs").insert({
    organization_id: ctx.organizationId,
    actor_id: ctx.userId,
    action: "organization_settings.updated",
    entity_type: "organization_settings",
    entity_id: updated.id,
    metadata: parsed.data,
  });

  return NextResponse.json({ settings: updated });
}
