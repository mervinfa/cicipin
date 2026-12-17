import type { NextRequest } from "next/server";
import { updateShareLocationSchema } from "@/features/vendor-profile/schemas";
import { updateVendorShareLocation } from "@/features/vendor-profile/server";
import {
  assertSameOrigin,
  fail,
  handleRouteError,
  ok,
} from "@/shared/lib/http";
import { requireRole } from "@/shared/lib/session";

export async function PATCH(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("VENDOR");

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return fail(400, "BAD_REQUEST", "Body JSON tidak valid.");
    }

    const parsed = updateShareLocationSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Koordinat tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await updateVendorShareLocation(user.id, parsed.data);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
