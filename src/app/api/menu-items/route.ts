import type { NextRequest } from "next/server";
import { requireRole } from "@/shared/lib/session";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { createMenuItemSchema } from "@/features/menu/schemas";
import { createMenuItem, listMyMenuItems } from "@/features/menu/server";

export async function GET() {
  try {
    const user = await requireRole("VENDOR");
    const items = await listMyMenuItems(user.vendorId);
    return ok(items);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("VENDOR");
    const raw = await req.json().catch(() => null);
    const parsed = createMenuItemSchema.safeParse(raw);
    if (!parsed.success) {
      return fail(400, "VALIDATION_ERROR", "Data menu tidak valid.", {
        issues: parsed.error.issues,
      });
    }
    const item = await createMenuItem(user.vendorId, parsed.data);
    return ok(item, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
