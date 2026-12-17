import type { NextRequest } from "next/server";
import { createReviewSchema } from "@/features/reviews/schemas";
import { createVerifiedReview } from "@/features/reviews/server";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { requireRole } from "@/shared/lib/session";

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("CUSTOMER");
    const body = await req.json().catch(() => null);
    const parsed = createReviewSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data ulasan tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const created = await createVerifiedReview(user.id, parsed.data);
    return ok(created, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
