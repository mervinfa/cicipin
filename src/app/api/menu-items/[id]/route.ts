import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/shared/lib/session";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { updateMenuItemSchema } from "@/features/menu/schemas";
import { deleteMenuItem, updateMenuItem } from "@/features/menu/server";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("VENDOR");
    const { id } = await context.params;
    const raw = await req.json().catch(() => null);
    const parsed = updateMenuItemSchema.safeParse(raw);
    if (!parsed.success) {
      return fail(400, "VALIDATION_ERROR", "Data pembaruan menu tidak valid.", {
        issues: parsed.error.issues,
      });
    }
    const item = await updateMenuItem(user.vendorId, id, parsed.data);
    return ok(item);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("VENDOR");
    const { id } = await context.params;
    await deleteMenuItem(user.vendorId, id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleRouteError(err);
  }
}
