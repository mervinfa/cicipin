import type { NextRequest } from "next/server";
import { requireRole } from "@/shared/lib/session";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { updateStockSchema } from "@/features/menu/schemas";
import { updateMenuItemStock } from "@/features/menu/server";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("VENDOR");
    const { id } = await context.params;
    const raw = await req.json().catch(() => null);
    const parsed = updateStockSchema.safeParse(raw);
    if (!parsed.success) {
      return fail(400, "VALIDATION_ERROR", "Status stok tidak valid.", {
        issues: parsed.error.issues,
      });
    }
    const item = await updateMenuItemStock(user.vendorId, id, parsed.data.stockStatus);
    return ok(item);
  } catch (err) {
    return handleRouteError(err);
  }
}
