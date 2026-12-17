import { NextResponse, type NextRequest } from "next/server";
import { deleteDemandPin } from "@/features/demand/server";
import { assertSameOrigin, handleRouteError } from "@/shared/lib/http";
import { requireRole } from "@/shared/lib/session";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("CUSTOMER");
    const { id } = await context.params;
    await deleteDemandPin(user.id, id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleRouteError(err);
  }
}
