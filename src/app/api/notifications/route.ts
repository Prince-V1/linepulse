import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getAuthContext } from "@/lib/auth/context";

const patchSchema = z.object({
  id: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export async function PATCH(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const supabase = await createClient();
  const nowIso = new Date().toISOString();

  if (parsed.data.markAll) {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true, read_at: nowIso })
      .eq("organization_id", ctx.organizationId)
      .eq("user_id", ctx.userId)
      .eq("is_read", false);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  if (parsed.data.id) {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true, read_at: nowIso })
      .eq("id", parsed.data.id)
      .eq("organization_id", ctx.organizationId)
      .eq("user_id", ctx.userId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Provide id or markAll" }, { status: 400 });
}
