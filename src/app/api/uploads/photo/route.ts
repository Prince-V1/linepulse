import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { createClient } from "@/lib/supabase/server";
import { getAuthContext } from "@/lib/auth/context";
import { checkRateLimit } from "@/lib/rate-limit";

const MAX_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function hasValidImageMagicBytes(buf: Uint8Array, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mime === "image/webp") {
    return (
      buf[0] === 0x52 &&
      buf[1] === 0x49 &&
      buf[2] === 0x46 &&
      buf[3] === 0x46 &&
      buf[8] === 0x57 &&
      buf[9] === 0x45 &&
      buf[10] === 0x42 &&
      buf[11] === 0x50
    );
  }
  return false;
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx || !ctx.organizationId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`upload:${ctx.userId}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit exceeded. Wait a moment." },
      { status: 429 }
    );
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required" }, { status: 400 });
  }

  const ext = ALLOWED_MIME.get(file.type);
  if (!ext) {
    return NextResponse.json(
      { error: "Only JPEG, PNG, and WebP images are permitted." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image size must be between 1 byte and 5 MB." },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  if (!hasValidImageMagicBytes(bytes, file.type)) {
    return NextResponse.json(
      { error: "File contents do not match an allowed image format." },
      { status: 400 }
    );
  }

  const path = `${ctx.organizationId}/${randomUUID()}.${ext}`;
  const supabase = await createClient();

  const { error: uploadError } = await supabase.storage
    .from("fault-photos")
    .upload(path, bytes, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 400 });
  }

  const { data: signed } = await supabase.storage
    .from("fault-photos")
    .createSignedUrl(path, 3600);

  return NextResponse.json(
    {
      path,
      signedUrl: signed?.signedUrl ?? null,
    },
    { status: 201 }
  );
}
