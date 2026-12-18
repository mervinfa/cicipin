import crypto from "crypto";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { notify } from "@/features/notifications/server";
import { getEnv } from "@/shared/lib/env";
import { fail, handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";

const webhookSchema = z.object({
  order_id: z.string().min(1),
  status_code: z.string().min(1),
  gross_amount: z.string().min(1),
  signature_key: z.string().min(1),
  transaction_status: z.string().min(1),
  fraud_status: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const env = getEnv();
    if (!env.MIDTRANS_SERVER_KEY) {
      return fail(503, "BAD_REQUEST", "Midtrans belum dikonfigurasi.");
    }

    const body: unknown = await req.json().catch(() => null);
    const parsed = webhookSchema.safeParse(body);
    if (!parsed.success) {
      return fail(400, "BAD_REQUEST", "Payload webhook Midtrans tidak valid.");
    }

    const { order_id, status_code, gross_amount, signature_key, transaction_status, fraud_status } =
      parsed.data;

    const expectedSig = crypto
      .createHash("sha512")
      .update(`${order_id}${status_code}${gross_amount}${env.MIDTRANS_SERVER_KEY}`)
      .digest("hex");

    if (expectedSig !== signature_key) {
      return fail(403, "FORBIDDEN", "Signature webhook tidak valid.");
    }

    const order = await prisma.preOrder.findUnique({
      where: { midtransOrderId: order_id },
      include: {
        vendor: { select: { id: true, userId: true } },
      },
    });

    if (!order) {
      return fail(404, "NOT_FOUND", "Pesanan tidak ditemukan.");
    }

    let nextPaymentStatus = order.paymentStatus;
    if (
      transaction_status === "settlement" ||
      (transaction_status === "capture" && fraud_status === "accept")
    ) {
      nextPaymentStatus = "PAID";
    } else if (transaction_status === "expire") {
      nextPaymentStatus = "EXPIRED";
    } else if (transaction_status === "cancel" || transaction_status === "deny") {
      nextPaymentStatus = "FAILED";
    }

    if (nextPaymentStatus !== order.paymentStatus) {
      await prisma.preOrder.update({
        where: { id: order.id },
        data: {
          paymentStatus: nextPaymentStatus,
          ...(nextPaymentStatus === "PAID"
            ? { paidAt: new Date(), escrowStatus: "HELD" }
            : {}),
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

    return ok({ received: true, paymentStatus: nextPaymentStatus });
  } catch (err) {
    return handleRouteError(err);
  }
}
