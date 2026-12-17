import type { NextRequest } from "next/server";
import { voteCrowdPinSchema } from "@/features/crowd-pins/schemas";
import { voteCrowdPin } from "@/features/crowd-pins/server";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { requireUser } from "@/shared/lib/session";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = voteCrowdPinSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data suara tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await voteCrowdPin(user.id, id, parsed.data);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
