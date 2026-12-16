import type { NextRequest } from "next/server";
import { replaceScheduleSchema } from "@/features/vendor-profile/schemas";
import { replaceVendorSchedules } from "@/features/vendor-profile/server";
import {
  assertSameOrigin,
  fail,
  handleRouteError,
  ok,
} from "@/shared/lib/http";
import { requireRole } from "@/shared/lib/session";

export async function PUT(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("VENDOR");

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return fail(400, "BAD_REQUEST", "Body JSON tidak valid.");
    }

    const parsed = replaceScheduleSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data jadwal tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const schedules = await replaceVendorSchedules(user.id, parsed.data);
    return ok({ days: schedules });
  } catch (err) {
    return handleRouteError(err);
  }
}
