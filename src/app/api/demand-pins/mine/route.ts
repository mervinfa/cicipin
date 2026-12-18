import { listMyDemandPins } from "@/features/demand/server";
import { handleRouteError, ok } from "@/shared/lib/http";
import { requireRole } from "@/shared/lib/session";

export async function GET() {
  try {
    const user = await requireRole("CUSTOMER");
    const result = await listMyDemandPins(user.id);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
