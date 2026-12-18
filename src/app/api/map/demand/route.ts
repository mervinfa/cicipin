import type { NextRequest } from "next/server";
import { demandHeatmapQuerySchema } from "@/features/demand/schemas";
import { getDemandHeatmap } from "@/features/demand/server";
import { fail, handleRouteError, ok } from "@/shared/lib/http";

export async function GET(req: NextRequest) {
  try {
    const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = demandHeatmapQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Parameter heatmap tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await getDemandHeatmap(parsed.data);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
