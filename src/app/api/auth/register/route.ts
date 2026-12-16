import type { NextRequest } from "next/server";
import { registerSchema } from "@/features/auth/schemas";
import { registerUser } from "@/features/auth/server";
import {
  assertSameOrigin,
  fail,
  getClientIp,
  handleRouteError,
  ok,
} from "@/shared/lib/http";
import { checkRateLimit } from "@/shared/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);

    const ip = getClientIp(req);
    const limit = await checkRateLimit(`register:${ip}`, 5, 60_000);
    if (!limit.allowed) {
      return fail(429, "RATE_LIMITED", "Terlalu banyak percobaan pendaftaran. Coba lagi nanti.");
    }

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return fail(400, "BAD_REQUEST", "Body JSON tidak valid.");
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data pendaftaran tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await registerUser(parsed.data);
    return ok(result, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
