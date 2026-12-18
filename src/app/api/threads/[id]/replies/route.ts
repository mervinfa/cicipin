import type { NextRequest } from "next/server";
import { createReplySchema, replyListQuerySchema } from "@/features/threads/schemas";
import { createThreadReply, listThreadReplies } from "@/features/threads/server";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { requireUser } from "@/shared/lib/session";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = replyListQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Parameter paginasi tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const result = await listThreadReplies(id, parsed.data);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = createReplySchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Balasan tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const created = await createThreadReply(user, id, parsed.data);
    return ok(created, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
