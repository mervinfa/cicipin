import type { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { strongPasswordSchema } from "@/features/auth/schemas";
import {
  parsePasswordResetPayload,
  verifyPasswordResetToken,
} from "@/features/auth/server/password-reset";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { checkRateLimit } from "@/shared/lib/rate-limit";

const resetSchema = z
  .object({
    token: z.string().min(10, "Token reset tidak valid."),
    newPassword: strongPasswordSchema,
  })
  .strict();

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);

    const body: unknown = await req.json().catch(() => null);
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return fail(
        422,
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Data reset kata sandi tidak valid.",
      );
    }

    const payload = parsePasswordResetPayload(parsed.data.token);
    if (!payload) {
      return fail(400, "BAD_REQUEST", "Tautan reset kata sandi tidak valid.");
    }

    const limit = await checkRateLimit(`reset:${payload.uid}`, 5, 15 * 60_000);
    if (!limit.allowed) {
      return fail(429, "RATE_LIMITED", "Terlalu banyak percobaan reset. Coba lagi nanti.");
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.uid },
      select: { id: true, passwordHash: true, isSuspended: true },
    });

    if (!user || user.isSuspended) {
      return fail(400, "BAD_REQUEST", "Tautan reset kata sandi tidak valid atau kedaluwarsa.");
    }

    const verifiedUserId = verifyPasswordResetToken(parsed.data.token, user.passwordHash);
    if (!verifiedUserId) {
      return fail(400, "BAD_REQUEST", "Tautan reset sudah kedaluwarsa atau pernah digunakan.");
    }

    const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return ok({ reset: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
