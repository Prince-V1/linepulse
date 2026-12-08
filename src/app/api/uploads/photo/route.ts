import { randomUUID } from "crypto";
import { apiError, apiOk, requireApiAuth } from "@/lib/api/handler";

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
  const auth = await requireApiAuth(request, {
    rateLimitBucket: "upload:photo",
    maxRequests: 20,
  });
  if (!auth.ok) return auth.response;

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return apiError("Image file is required", 400);
  }

  const ext = ALLOWED_MIME.get(file.type);
  if (!ext) {
    return apiError("Only JPEG, PNG, and WebP images are permitted.", 400);
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return apiError("Image size must be between 1 byte and 5 MB.", 400);
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  if (!hasValidImageMagicBytes(bytes, file.type)) {
    return apiError("File contents do not match an allowed image format.", 400);
  }

  const path = `${auth.ctx.organizationId}/${randomUUID()}.${ext}`;
  const { error: uploadError } = await auth.supabase.storage
    .from("fault-photos")
    .upload(path, bytes, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return apiError(uploadError.message, 400);
  }

  const { data: signed } = await auth.supabase.storage
    .from("fault-photos")
    .createSignedUrl(path, 3600);

  return apiOk(
    {
      path,
      signedUrl: signed?.signedUrl ?? null,
    },
    201
  );
}
