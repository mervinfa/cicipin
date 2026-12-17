import type { NextRequest } from "next/server";
import { likeThread, unlikeThread } from "@/features/threads/server";
import { assertSameOrigin, handleRouteError, ok } from "@/shared/lib/http";
import { requireUser } from "@/shared/lib/session";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await context.params;
    const result = await likeThread(user.id, id);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await context.params;
    const result = await unlikeThread(user.id, id);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
