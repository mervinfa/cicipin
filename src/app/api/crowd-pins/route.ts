import type { NextRequest } from "next/server";
import { createCrowdPinSchema } from "@/features/crowd-pins/schemas";
import { createCrowdPin } from "@/features/crowd-pins/server";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { requireRole } from "@/shared/lib/session";

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("CUSTOMER");
    const body = await req.json().catch(() => null);
    const parsed = createCrowdPinSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data laporan warga tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const created = await createCrowdPin(user.id, parsed.data);
    return ok(created, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
