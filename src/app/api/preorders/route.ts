import type { NextRequest } from "next/server";
import { createPreOrderSchema } from "@/features/preorder/schemas";
import { createPreOrder, listPreOrders } from "@/features/preorder/server";
import {
  assertSameOrigin,
  fail,
  handleRouteError,
  ok,
} from "@/shared/lib/http";
import { checkRateLimit } from "@/shared/lib/rate-limit";
import { requireRole, requireUser } from "@/shared/lib/session";

export async function GET(req: NextRequest) {
  try {
    const user = await requireUser();
    const page = Math.max(1, Number(req.nextUrl.searchParams.get("page") ?? "1"));
    const pageSize = Math.min(
      50,
      Math.max(1, Number(req.nextUrl.searchParams.get("pageSize") ?? "20")),
    );
    const data = await listPreOrders(user, page, pageSize);
    return ok(data);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireRole("CUSTOMER");

    const limit = await checkRateLimit(`preorder:${user.id}`, 10, 3_600_000);
    if (!limit.allowed) {
      return fail(429, "RATE_LIMITED", "Terlalu banyak pre-order. Coba lagi nanti.");
    }

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return fail(400, "BAD_REQUEST", "Body JSON tidak valid.");
    }

    const parsed = createPreOrderSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data pesanan tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const created = await createPreOrder(user.id, parsed.data);
    return ok(created, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}
