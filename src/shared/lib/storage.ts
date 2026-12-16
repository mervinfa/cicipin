import "server-only";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getEnv } from "./env";

export const uploadPurposeSchema = z.enum(["PROFILE", "MENU", "THREAD", "REVIEW"]);
export type UploadPurpose = z.infer<typeof uploadPurposeSchema>;

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export type DetectedImageType = "image/jpeg" | "image/png" | "image/webp";

export function detectImageMime(buffer: Uint8Array): DetectedImageType | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function isValidOwnedImageUrl(url: string, userId: string): boolean {
  try {
    const env = getEnv();
    const expectedPrefix = `${env.SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/${env.SUPABASE_BUCKET}/${userId}/`;
    if (!url.startsWith(expectedPrefix)) return false;
    const remainder = url.slice(expectedPrefix.length);
    return remainder.length > 0 && !remainder.includes("..") && remainder.endsWith(".webp");
  } catch {
    return false;
  }
}

export async function uploadPublicWebp(
  path: string,
  buffer: Buffer,
): Promise<string> {
  const env = getEnv();
  const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const { error } = await supabase.storage
    .from(env.SUPABASE_BUCKET)
    .upload(path, buffer, {
      contentType: "image/webp",
      upsert: false,
    });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const { data } = supabase.storage.from(env.SUPABASE_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
