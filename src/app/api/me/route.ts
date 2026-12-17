import type { NextRequest } from "next/server";
import { z } from "zod";
import {
  assertSameOrigin,
  fail,
  handleRouteError,
  ok,
} from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { requireUser } from "@/shared/lib/session";

const updateMeSchema = z
  .object({
    name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80),
  })
  .strict();

export async function GET() {
  try {
    const sessionUser = await requireUser();
    const profile = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        vendor: {
          select: {
            id: true,
            businessName: true,
            category: true,
            mobility: true,
            description: true,
            photoUrl: true,
            addressNote: true,
            baseLat: true,
            baseLng: true,
          },
        },
      },
    });

    if (!profile) {
      return fail(404, "NOT_FOUND", "Pengguna tidak ditemukan.");
    }

    return ok({
      id: profile.id,
      name: profile.name,
      email: profile.email,
      role: profile.role,
      vendorId: profile.vendor?.id ?? null,
      vendor: profile.vendor,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const sessionUser = await requireUser();

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return fail(400, "BAD_REQUEST", "Body JSON tidak valid.");
    }

    const parsed = updateMeSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data profil tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const updated = await prisma.user.update({
      where: { id: sessionUser.id },
      data: { name: parsed.data.name.trim() },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return ok(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
