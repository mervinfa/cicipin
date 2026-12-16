import { handleRouteError, ok } from "@/shared/lib/http";
import { requireUser } from "@/shared/lib/session";

export async function GET() {
  try {
    const user = await requireUser();
    return ok({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      vendorId: user.vendorId,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
