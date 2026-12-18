import type { NextRequest } from "next/server";
import { z } from "zod";
import { notify } from "@/features/notifications/server";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { checkRateLimit } from "@/shared/lib/rate-limit";
import { requireUser } from "@/shared/lib/session";

const sendChatSchema = z
  .object({
    message: z.string().trim().min(1, "Pesan tidak boleh kosong.").max(500),
    customerId: z.string().min(1).optional(),
  })
  .strict();

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ vendorId: string }> },
) {
  try {
    const user = await requireUser();
    const { vendorId } = await context.params;
    const requestedCustomerId = req.nextUrl.searchParams.get("customerId");

    const vendor = await prisma.vendor.findUnique({
      where: { id: vendorId },
      select: { id: true, userId: true, businessName: true },
    });
    if (!vendor) {
      return fail(404, "NOT_FOUND", "UMKM tidak ditemukan.");
    }

    const isVendorOwner = vendor.userId === user.id;
    const customerId = isVendorOwner ? requestedCustomerId : user.id;

    if (!customerId) {
      return fail(400, "BAD_REQUEST", "customerId wajib diisi untuk pemilik lapak.");
    }

    const messages = await prisma.chatMessage.findMany({
      where: { vendorId, customerId },
      orderBy: { createdAt: "asc" },
      take: 100,
      select: {
        id: true,
        senderId: true,
        message: true,
        createdAt: true,
        sender: { select: { name: true } },
      },
    });

    return ok({
      vendorName: vendor.businessName,
      items: messages.map((m) => ({
        id: m.id,
        senderId: m.senderId,
        senderName: m.sender.name,
        isMine: m.senderId === user.id,
        message: m.message,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ vendorId: string }> },
) {
  try {
    assertSameOrigin(req);
    const user = await requireUser();
    const { vendorId } = await context.params;

    const rate = await checkRateLimit(`chat:send:${user.id}`, 30, 60_000, new Date());
    if (!rate.allowed) {
      return fail(429, "RATE_LIMITED", "Terlalu banyak pesan. Tunggu sebentar.");
    }

    const body: unknown = await req.json().catch(() => null);
    const parsed = sendChatSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Pesan tidak valid.");
    }

    const vendor = await prisma.vendor.findUnique({
      where: { id: vendorId },
      select: { id: true, userId: true, businessName: true },
    });
    if (!vendor) {
      return fail(404, "NOT_FOUND", "UMKM tidak ditemukan.");
    }

    const isVendorOwner = vendor.userId === user.id;
    const customerId = isVendorOwner ? parsed.data.customerId : user.id;
    if (!customerId) {
      return fail(400, "BAD_REQUEST", "customerId wajib diisi.");
    }

    const created = await prisma.chatMessage.create({
      data: {
        vendorId,
        customerId,
        senderId: user.id,
        message: parsed.data.message,
      },
      select: {
        id: true,
        senderId: true,
        message: true,
        createdAt: true,
      },
    });

    const recipientId = isVendorOwner ? customerId : vendor.userId;
    if (recipientId !== user.id) {
      await notify([recipientId], {
        vendorId: vendor.id,
        type: "PREORDER_STATUS",
        title: `Pesan baru dari ${user.name}`,
        body: parsed.data.message.slice(0, 100),
        refId: created.id,
      });
    }

    return ok(
      {
        id: created.id,
        senderId: created.senderId,
        senderName: user.name,
        isMine: true,
        message: created.message,
        createdAt: created.createdAt.toISOString(),
      },
      201,
    );
  } catch (err) {
    return handleRouteError(err);
  }
}
