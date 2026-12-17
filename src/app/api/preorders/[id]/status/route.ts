import type { NextRequest } from "next/server";
import { updatePreOrderStatusSchema } from "@/features/preorder/schemas";
import { updatePreOrderStatus } from "@/features/preorder/server";
import {
  assertSameOrigin,
  fail,
  handleRouteError,
  ok,
} from "@/shared/lib/http";
import { requireUser } from "@/shared/lib/session";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await context.params;

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return fail(400, "BAD_REQUEST", "Body JSON tidak valid.");
    }

    const parsed = updatePreOrderStatusSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Status pesanan tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const updated = await updatePreOrderStatus(user, id, parsed.data);
    return ok(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
