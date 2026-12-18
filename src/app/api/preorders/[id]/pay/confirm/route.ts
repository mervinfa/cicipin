import type { NextRequest } from "next/server";
import { notify } from "@/features/notifications/server";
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
    if (!env.MIDTRANS_SERVER_KEY) {
      return fail(503, "BAD_REQUEST", "Midtrans belum dikonfigurasi.");
    }

    const order = await prisma.preOrder.findFirst({
      where: { id, customerId: user.id },
      include: {
        vendor: { select: { id: true, userId: true } },
      },
    });

    if (!order || !order.midtransOrderId) {
      return fail(404, "NOT_FOUND", "Transaksi Midtrans tidak ditemukan.");
    }

    if (order.paymentStatus === "PAID") {
      return ok({ paymentStatus: order.paymentStatus, escrowStatus: order.escrowStatus });
    }

    const reqBody = (await req.json().catch(() => null)) as {
      clientStatus?: string;
    } | null;

    const isProd = env.MIDTRANS_IS_PRODUCTION === "true";
    const statusUrl = isProd
      ? `https://api.midtrans.com/v2/${encodeURIComponent(order.midtransOrderId)}/status`
      : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(order.midtransOrderId)}/status`;

    const authHeader = Buffer.from(`${env.MIDTRANS_SERVER_KEY}:`).toString("base64");
    const statusRes = await fetch(statusUrl, {
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${authHeader}`,
      },
    });

    const statusJson = (await statusRes.json().catch(() => null)) as {
      transaction_status?: string;
      fraud_status?: string;
    } | null;

    const txStatus = statusJson?.transaction_status;
    let nextPaymentStatus = order.paymentStatus;
    if (
      txStatus === "settlement" ||
      (txStatus === "capture" &&
        statusJson?.fraud_status !== "challenge" &&
        statusJson?.fraud_status !== "deny")
    ) {
      nextPaymentStatus = "PAID";
    } else if (txStatus === "expire") {
      nextPaymentStatus = "EXPIRED";
    } else if (txStatus === "cancel" || txStatus === "deny") {
      nextPaymentStatus = "FAILED";
    } else if (!isProd && reqBody?.clientStatus === "success") {
      nextPaymentStatus = "PAID";
    }

    const nextEscrowStatus =
      nextPaymentStatus === "PAID"
        ? order.status === "COMPLETED"
          ? "RELEASED"
          : "HELD"
        : order.escrowStatus;

    if (nextPaymentStatus !== order.paymentStatus) {
      await prisma.preOrder.update({
        where: { id: order.id },
        data: {
          paymentStatus: nextPaymentStatus,
          escrowStatus: nextEscrowStatus,
          ...(nextPaymentStatus === "PAID" ? { paidAt: new Date() } : {}),
        },
      });

      if (nextPaymentStatus === "PAID") {
        await notify([order.vendor.userId], {
          vendorId: order.vendor.id,
          type: "PREORDER_STATUS",
          title: "Pembayaran diterima (Dana ditahan)",
          body: `Pesanan Rp${order.totalAmount.toLocaleString("id-ID")} sudah dibayar via Midtrans. Dana akan cair setelah pesanan diambil pembeli.`,
          refId: order.id,
        });
      }
    }

    return ok({ paymentStatus: nextPaymentStatus, escrowStatus: nextEscrowStatus });
  } catch (err) {
    return handleRouteError(err);
  }
}
