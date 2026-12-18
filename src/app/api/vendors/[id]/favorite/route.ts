import type { NextRequest } from "next/server";
import {
  addFavoriteVendor,
  removeFavoriteVendor,
} from "@/features/favorites/server";
import { assertSameOrigin, handleRouteError, ok } from "@/shared/lib/http";
import { requireRole } from "@/shared/lib/session";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("CUSTOMER");
    const { id } = await context.params;
    const result = await addFavoriteVendor(user.id, id);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("CUSTOMER");
    const { id } = await context.params;
    const result = await removeFavoriteVendor(user.id, id);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
