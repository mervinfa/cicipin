import type { NextRequest } from "next/server";
import { mapCrowdPinsQuerySchema } from "@/features/crowd-pins/schemas";
import { getActiveCrowdPins } from "@/features/crowd-pins/server";
import { fail, handleRouteError, ok } from "@/shared/lib/http";

export async function GET(req: NextRequest) {
  try {
    const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = mapCrowdPinsQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Parameter peta laporan warga tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await getActiveCrowdPins(parsed.data);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
