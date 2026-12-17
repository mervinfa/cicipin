import type { NextRequest } from "next/server";
import { markNotificationRead } from "@/features/notifications/server";
import { assertSameOrigin, handleRouteError, ok } from "@/shared/lib/http";
import { requireUser } from "@/shared/lib/session";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await context.params;
    const result = await markNotificationRead(user.id, id);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
