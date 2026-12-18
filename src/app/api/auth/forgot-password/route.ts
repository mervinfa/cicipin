import type { NextRequest } from "next/server";
import { z } from "zod";
import { createPasswordResetToken } from "@/features/auth/server/password-reset";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { checkRateLimit } from "@/shared/lib/rate-limit";

const forgotSchema = z
  .object({
    email: z.string().trim().email("Format email tidak valid."),
  })
  .strict();

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);

    const body: unknown = await req.json().catch(() => null);
    const parsed = forgotSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        422,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Format email tidak valid.",
      );
    }

    const email = parsed.data.email.toLowerCase();
    const limit = await checkRateLimit(`forgot:${email}`, 5, 15 * 60_000);
    if (!limit.allowed) {
      return fail(429, "RATE_LIMITED", "Terlalu banyak permintaan reset. Coba lagi nanti.");
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true, isSuspended: true },
    });

    if (!user) {
      return fail(404, "NOT_FOUND", "Email tidak terdaftar.");
    }

    if (user.isSuspended) {
      return fail(403, "FORBIDDEN", "Akun ini sedang dinonaktifkan oleh admin.");
    }

    const token = createPasswordResetToken(user.id, user.passwordHash);
    return ok({
      resetUrl: `/reset-password?token=${encodeURIComponent(token)}`,
      expiresInMinutes: 15,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
