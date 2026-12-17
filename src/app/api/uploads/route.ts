import { randomUUID } from "crypto";
import type { NextRequest } from "next/server";
import sharp from "sharp";
import {
  assertSameOrigin,
  fail,
  handleRouteError,
  ok,
} from "@/shared/lib/http";
import { checkRateLimit } from "@/shared/lib/rate-limit";
import { requireUser } from "@/shared/lib/session";
import {
  detectImageMime,
  MAX_UPLOAD_BYTES,
  uploadPublicWebp,
  uploadPurposeSchema,
} from "@/shared/lib/storage";

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();

    const limit = await checkRateLimit(`upload:${user.id}`, 10, 60_000);
    if (!limit.allowed) {
      return fail(429, "RATE_LIMITED", "Terlalu banyak unggahan. Coba lagi nanti.");
    }

    const formData = await req.formData().catch(() => null);
    if (!formData) {
      return fail(400, "BAD_REQUEST", "Form data tidak valid.");
    }

    const purposeRaw = formData.get("purpose");
    const parsedPurpose = uploadPurposeSchema.safeParse(purposeRaw);
    if (!parsedPurpose.success) {
      return fail(422, "VALIDATION_ERROR", "Tujuan unggahan tidak valid.");
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return fail(422, "VALIDATION_ERROR", "Berkas gambar wajib disertakan.");
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return fail(413, "FILE_TOO_LARGE", "Ukuran gambar maksimal 4 MB.");
    }

    const arrayBuffer = await file.arrayBuffer();
    const inputBuffer = Buffer.from(arrayBuffer);
    if (inputBuffer.length > MAX_UPLOAD_BYTES) {
      return fail(413, "FILE_TOO_LARGE", "Ukuran gambar maksimal 4 MB.");
    }

    const mime = detectImageMime(inputBuffer);
    if (!mime) {
      return fail(
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        "Format gambar harus JPEG, PNG, atau WebP.",
      );
    }

    // sharp.rotate() auto-orients and strips EXIF metadata by default
    const webpBuffer = await sharp(inputBuffer)
      .rotate()
      .resize({ width: 1280, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    const objectPath = `${user.id}/${parsedPurpose.data}/${randomUUID()}.webp`;
    const url = await uploadPublicWebp(objectPath, webpBuffer);

    return ok({ url }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
