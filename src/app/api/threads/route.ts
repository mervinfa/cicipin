import type { NextRequest } from "next/server";
import { createThreadSchema, threadListQuerySchema } from "@/features/threads/schemas";
import { createThread, listThreads } from "@/features/threads/server";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { getSessionUser, requireUser } from "@/shared/lib/session";

export async function GET(req: NextRequest) {
  try {
    const raw = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = threadListQuerySchema.safeParse(raw);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Parameter pencarian komunitas tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const viewer = await getSessionUser();
    const result = await listThreads(parsed.data, viewer?.id ?? null);
    return ok(result);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = createThreadSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data postingan tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const created = await createThread(user, parsed.data);
    return ok(created, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
