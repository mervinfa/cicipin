import type { NextRequest } from "next/server";
import { startShareSchema } from "@/features/vendor-profile/schemas";
import {
  startVendorShare,
  stopVendorShare,
} from "@/features/vendor-profile/server";
import {
  assertSameOrigin,
  fail,
  handleRouteError,
  ok,
} from "@/shared/lib/http";
import { requireRole } from "@/shared/lib/session";

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("VENDOR");

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return fail(400, "BAD_REQUEST", "Body JSON tidak valid.");
    }

    const parsed = startShareSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data shareloc tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await startVendorShare(user.id, parsed.data);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("VENDOR");
    const result = await stopVendorShare(user.id);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
