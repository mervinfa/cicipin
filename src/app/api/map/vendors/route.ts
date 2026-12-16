import type { NextRequest } from "next/server";
import { mapQuerySchema } from "@/features/live-map/schemas";
import { getMapVendors } from "@/features/live-map/server";
import { fail, handleRouteError, ok } from "@/shared/lib/http";

export async function GET(req: NextRequest) {
  try {
    const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = mapQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Parameter peta tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const items = await getMapVendors(parsed.data);
    return ok({ items });
  } catch (err) {
    return handleRouteError(err);
  }
}
