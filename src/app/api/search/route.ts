import type { NextRequest } from "next/server";
import { fail, getClientIp, handleRouteError, ok } from "@/shared/lib/http";
import { checkRateLimit } from "@/shared/lib/rate-limit";
import { searchQuerySchema } from "@/features/search/schemas";
import { searchVendors } from "@/features/search/server";

export async function GET(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = await checkRateLimit(`search:${ip}`, 60, 60_000);
    if (!limit.allowed) {
      return fail(429, "RATE_LIMITED", "Terlalu banyak pencarian. Coba lagi sebentar.");
    }

    const sp = req.nextUrl.searchParams;
    const parsed = searchQuerySchema.safeParse({
      q: sp.get("q") ?? "",
      lat: sp.get("lat"),
      lng: sp.get("lng"),
      radiusM: sp.get("radiusM") ?? undefined,
      category: sp.get("category") ?? undefined,
      mobility: sp.get("mobility") ?? undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });

    if (!parsed.success) {
      return fail(400, "VALIDATION_ERROR", "Parameter pencarian tidak valid.", {
        issues: parsed.error.issues,
      });
    }

    const result = await searchVendors(parsed.data);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
