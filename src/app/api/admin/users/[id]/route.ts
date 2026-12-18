import type { NextRequest } from "next/server";
import { z } from "zod";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { requireRole } from "@/shared/lib/session";

const patchUserSchema = z
  .object({
    isSuspended: z.boolean(),
    suspendedReason: z.string().trim().max(200).nullable().optional(),
  })
  .strict();

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const admin = await requireRole("ADMIN");
    const { id } = await context.params;

    if (id === admin.id) {
      return fail(409, "CONFLICT", "Admin tidak dapat memblokir akunnya sendiri.");
    }

    const body: unknown = await req.json().catch(() => null);
    const parsed = patchUserSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data moderasi pengguna tidak valid.");
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        isSuspended: parsed.data.isSuspended,
        suspendedReason: parsed.data.isSuspended
          ? parsed.data.suspendedReason?.trim() || "Melanggar ketentuan Cicipin."
          : null,
      },
      select: {
        id: true,
        isSuspended: true,
        suspendedReason: true,
      },
    });

    return ok(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
