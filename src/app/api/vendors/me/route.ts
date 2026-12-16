import type { NextRequest } from "next/server";
import { updateVendorSchema } from "@/features/vendor-profile/schemas";
import { getMyVendor, updateMyVendor } from "@/features/vendor-profile/server";
import {
  assertSameOrigin,
  fail,
  handleRouteError,
  ok,
} from "@/shared/lib/http";
import { requireRole } from "@/shared/lib/session";

export async function GET() {
  try {
    const user = await requireRole("VENDOR");
    const vendor = await getMyVendor(user.id);
    return ok(vendor);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("VENDOR");

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return fail(400, "BAD_REQUEST", "Body JSON tidak valid.");
    }

    const parsed = updateVendorSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data profil usaha tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const updated = await updateMyVendor(user.id, parsed.data);
    return ok(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
