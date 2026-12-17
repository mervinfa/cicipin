import { NextResponse, type NextRequest } from "next/server";
import { deleteThread } from "@/features/threads/server";
import { assertSameOrigin, handleRouteError } from "@/shared/lib/http";
import { requireUser } from "@/shared/lib/session";

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await context.params;
    await deleteThread(user.id, id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleRouteError(err);
  }
}
