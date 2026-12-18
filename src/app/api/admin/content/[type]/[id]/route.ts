import type { NextRequest } from "next/server";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { requireRole } from "@/shared/lib/session";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ type: string; id: string }> },
) {
  try {
    assertSameOrigin(req);
    await requireRole("ADMIN");
    const { type, id } = await context.params;

    if (type === "THREAD") {
      await prisma.communityThread.delete({ where: { id } });
      return ok({ deleted: true });
    }

    if (type === "CROWD_PIN") {
      await prisma.crowdsourcedPin.delete({ where: { id } });
      return ok({ deleted: true });
    }

    return fail(400, "BAD_REQUEST", "Tipe konten tidak didukung.");
  } catch (err) {
    return handleRouteError(err);
  }
}
