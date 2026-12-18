import type { NextRequest } from "next/server";
import { getEnv } from "@/shared/lib/env";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { requireUser } from "@/shared/lib/session";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { id } = await context.params;

    const env = getEnv();
    if (!env.MIDTRANS_SERVER_KEY || !env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY) {
      return fail(
        503,
        "BAD_REQUEST",
        "Midtrans belum dikonfigurasi. Tambahkan MIDTRANS_SERVER_KEY dan NEXT_PUBLIC_MIDTRANS_CLIENT_KEY di .env.",
      );
    }

    const order = await prisma.preOrder.findFirst({
      where: { id, customerId: user.id },
      include: {
        customer: { select: { name: true, email: true } },
        vendor: { select: { businessName: true } },
        items: true,
      },
    });

    if (!order) {
      return fail(404, "NOT_FOUND", "Pesanan tidak ditemukan.");
    }

    if (order.paymentStatus === "PAID") {
      return fail(409, "CONFLICT", "Pesanan ini sudah dibayar.");
    }

    if (!["PENDING", "ACCEPTED", "READY"].includes(order.status)) {
      return fail(409, "ORDER_STATE_CONFLICT", "Pesanan tidak dapat dibayar pada status ini.");
    }

    const isProd = env.MIDTRANS_IS_PRODUCTION === "true";
    const snapUrl = isProd
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";

    const midtransOrderId = order.midtransOrderId ?? `CICIPIN-${order.id}-${Date.now()}`;
    const authHeader = Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString("base64");

    const snapRes = await fetch(snapUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: midtransOrderId,
          gross_amount: order.totalAmount,
        },
        item_details: order.items.map((item) => ({
          id: item.id,
          price: item.priceSnapshot,
          quantity: item.quantity,
          name: item.nameSnapshot.slice(0, 50),
        })),
        customer_details: {
          first_name: order.customer.name,
          email: order.customer.email,
        },
      }),
    });

    const snapJson = (await snapRes.json().catch(() => null)) as {
      token?: string;
      redirect_url?: string;
      error_messages?: string[];
    } | null;

    if (!snapRes.ok || !snapJson?.token) {
      return fail(
        502,
        "BAD_REQUEST",
        snapJson?.error_messages?.[0] ?? "Gagal membuat transaksi Midtrans.",
      );
    }

    await prisma.preOrder.update({
      where: { id: order.id },
      data: {
        midtransOrderId,
        snapToken: snapJson.token,
      },
    });

    return ok({
      snapToken: snapJson.token,
      redirectUrl: snapJson.redirect_url ?? null,
      clientKey: env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY,
      isProduction: isProd,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
