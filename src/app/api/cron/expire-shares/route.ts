import type { NextRequest } from "next/server";
import { getEnv } from "@/shared/lib/env";
import { fail, handleRouteError, ok } from "@/shared/lib/http";
import { expireStaleShares } from "@/shared/lib/vendor-expiry";

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    const env = getEnv();
    if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
      return fail(401, "UNAUTHENTICATED", "Token cron tidak valid.");
    }

    const expiredCount = await expireStaleShares(new Date());
    return ok({ expiredCount });
  } catch (err) {
    return handleRouteError(err);
  }
}
