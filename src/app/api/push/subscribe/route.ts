import type { NextRequest } from "next/server";
import { z } from "zod";
import { getEnv } from "@/shared/lib/env";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { requireUser } from "@/shared/lib/session";

const subscriptionSchema = z
  .object({
    endpoint: z.string().url(),
    keys: z.object({
      p256dh: z.string().min(1),
      auth: z.string().min(1),
    }),
  })
  .strict();

export async function GET() {
  const env = getEnv();
  return ok({
    vapidPublicKey: env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null,
  });
}

export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();

    const body: unknown = await req.json().catch(() => null);
    const parsed = subscriptionSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data langganan push tidak valid.");
    }

    await prisma.pushSubscription.upsert({
      where: { endpoint: parsed.data.endpoint },
      update: {
        userId: user.id,
        p256dh: parsed.data.keys.p256dh,
        auth: parsed.data.keys.auth,
      },
      create: {
        userId: user.id,
        endpoint: parsed.data.endpoint,
        p256dh: parsed.data.keys.p256dh,
        auth: parsed.data.keys.auth,
      },
    });

    return ok({ subscribed: true }, 201);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const body = (await req.json().catch(() => null)) as { endpoint?: string } | null;

    if (body?.endpoint) {
      await prisma.pushSubscription.deleteMany({
        where: { userId: user.id, endpoint: body.endpoint },
      });
    } else {
      await prisma.pushSubscription.deleteMany({
        where: { userId: user.id },
      });
    }

    return ok({ unsubscribed: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
