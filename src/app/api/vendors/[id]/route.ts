import type { NextRequest } from "next/server";
import { z } from "zod";
import { fail, handleRouteError, ok } from "@/shared/lib/http";
import { getVendorDetail } from "@/features/vendor-detail/server";

type RouteContext = { params: Promise<{ id: string }> };

const coordsSchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lng: z.coerce.number().finite().min(-180).max(180),
});

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const sp = req.nextUrl.searchParams;
    const latParam = sp.get("lat");
    const lngParam = sp.get("lng");

    let coords: { lat: number; lng: number } | undefined;
    if (latParam !== null || lngParam !== null) {
      const parsed = coordsSchema.safeParse({ lat: latParam, lng: lngParam });
      if (!parsed.success) {
        return fail(400, "VALIDATION_ERROR", "Koordinat tidak valid.");
      }
      coords = parsed.data;
    }

    const detail = await getVendorDetail(id, coords);
    return ok(detail);
  } catch (err) {
    return handleRouteError(err);
  }
}
