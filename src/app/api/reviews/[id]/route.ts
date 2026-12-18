import type { NextRequest } from "next/server";
import { updateReviewSchema } from "@/features/reviews/schemas";
import { updateVerifiedReview } from "@/features/reviews/server";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { requireRole } from "@/shared/lib/session";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("CUSTOMER");
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = updateReviewSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data pembaruan ulasan tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const updated = await updateVerifiedReview(user.id, id, parsed.data);
    return ok(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
