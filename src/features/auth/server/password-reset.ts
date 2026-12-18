import "server-only";
import crypto from "crypto";
import { getEnv } from "@/shared/lib/env";

const RESET_TTL_MS = 15 * 60 * 1000;

type ResetPayload = {
  uid: string;
  exp: number;
};

function signPayload(encodedPayload: string, passwordHash: string): string {
  const { AUTH_SECRET } = getEnv();
  const key = `${AUTH_SECRET}:${passwordHash.slice(-16)}`;
  return crypto.createHmac("sha256", key).update(encodedPayload).digest("base64url");
}

export function createPasswordResetToken(
  userId: string,
  passwordHash: string,
  nowMs = Date.now(),
): string {
  const payload: ResetPayload = {
    uid: userId,
    exp: nowMs + RESET_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded, passwordHash);
  return `${encoded}.${sig}`;
}

export function parsePasswordResetPayload(token: string): ResetPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  try {
    const raw = Buffer.from(parts[0], "base64url").toString("utf8");
    const parsed = JSON.parse(raw) as Partial<ResetPayload>;
    if (typeof parsed.uid !== "string" || typeof parsed.exp !== "number") {
      return null;
    }
    return { uid: parsed.uid, exp: parsed.exp };
  } catch {
    return null;
  }
}

export function verifyPasswordResetToken(
  token: string,
  passwordHash: string,
  nowMs = Date.now(),
): string | null {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const payload = parsePasswordResetPayload(token);
  if (!payload || payload.exp <= nowMs) return null;

  const expectedSig = signPayload(parts[0], passwordHash);
  const actualBuf = Buffer.from(parts[1]);
  const expectedBuf = Buffer.from(expectedSig);
  if (actualBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(actualBuf, expectedBuf)) return null;

  return payload.uid;
}
