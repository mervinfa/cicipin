import type { NextRequest } from "next/server";
import { reviewListQuerySchema } from "@/features/reviews/schemas";
import { listVendorReviews } from "@/features/reviews/server";
import { fail, handleRouteError, ok } from "@/shared/lib/http";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = reviewListQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Parameter paginasi tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await listVendorReviews(id, parsed.data);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
