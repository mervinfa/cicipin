import type { NextRequest } from "next/server";
import { favoritesListQuerySchema } from "@/features/favorites/schemas";
import { listFavoriteVendors } from "@/features/favorites/server";
import { fail, handleRouteError, ok } from "@/shared/lib/http";
import { requireRole } from "@/shared/lib/session";

export async function GET(req: NextRequest) {
  try {
    const user = await requireRole("CUSTOMER");
    const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = favoritesListQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Parameter paginasi tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await listFavoriteVendors(user.id, parsed.data);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
