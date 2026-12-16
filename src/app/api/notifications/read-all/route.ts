import type { NextRequest } from "next/server";
import { markAllNotificationsRead } from "@/features/notifications/server";
import { assertSameOrigin, handleRouteError, ok } from "@/shared/lib/http";
import { requireUser } from "@/shared/lib/session";

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const result = await markAllNotificationsRead(user.id);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
