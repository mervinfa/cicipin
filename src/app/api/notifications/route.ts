import type { NextRequest } from "next/server";
import { notificationListQuerySchema } from "@/features/notifications/schemas";
import { listNotifications } from "@/features/notifications/server";
import { fail, handleRouteError, ok } from "@/shared/lib/http";
import { requireUser } from "@/shared/lib/session";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = notificationListQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Parameter paginasi tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await listNotifications(user.id, parsed.data);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
