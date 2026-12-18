import "server-only";
import type { PreOrderStatus } from "@prisma/client";
import { notify } from "@/features/notifications/server";
import { AppError } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import type { SessionUser } from "@/shared/lib/session";
import { isEffectivelyOpen } from "@/shared/lib/vendor-status";
import type { CreatePreOrderInput, UpdatePreOrderStatusInput } from "../schemas";
import { expirePendingPreOrders, transitionPreOrder } from "./state-machine";

export async function createPreOrder(
  customerId: string,
  input: CreatePreOrderInput,
  now = new Date(),
) {
  await expirePendingPreOrders(now);

  const vendor = await prisma.vendor.findUnique({
    where: { id: input.vendorId },
    select: {
      id: true,
      userId: true,
      businessName: true,
      mobility: true,
      isOpen: true,
      shareExpiresAt: true,
    },
  });

  if (!vendor) {
    throw new AppError(404, "NOT_FOUND", "UMKM tidak ditemukan.");
  }

  if (vendor.mobility === "MOBILE" && !isEffectivelyOpen(vendor, now)) {
    throw new AppError(
      409,
      "VENDOR_NOT_AVAILABLE",
      "Pedagang keliling sedang tidak aktif.",
    );
  }

  const pendingCount = await prisma.preOrder.count({
    where: {
      customerId,
      vendorId: vendor.id,
      status: "PENDING",
    },
  });

  if (pendingCount >= 2) {
    throw new AppError(
      409,
      "TOO_MANY_PENDING",
      "Maksimal 2 pesanan menunggu konfirmasi per pedagang.",
    );
  }

  const menuIds = input.items.map((i) => i.menuItemId);
  const menuItems = await prisma.menuItem.findMany({
    where: {
      id: { in: menuIds },
      vendorId: vendor.id,
    },
    select: {
      id: true,
      name: true,
      price: true,
      stockStatus: true,
    },
  });

  const menuMap = new Map(menuItems.map((m) => [m.id, m]));
  let totalAmount = 0;

  const orderLines = input.items.map((line) => {
    const menu = menuMap.get(line.menuItemId);
    if (!menu) {
      throw new AppError(422, "VALIDATION_ERROR", "Menu tidak ditemukan di UMKM ini.");
    }
    if (menu.stockStatus === "HABIS") {
      throw new AppError(
        409,
        "ITEM_SOLD_OUT",
        `Menu "${menu.name}" sedang habis.`,
      );
    }
    totalAmount += menu.price * line.quantity;
    return {
      menuItemId: menu.id,
      nameSnapshot: menu.name,
      priceSnapshot: menu.price,
      quantity: line.quantity,
    };
  });

  const expiresAt = new Date(now.getTime() + 30 * 60_000);

  const created = await prisma.$transaction(async (tx) => {
    return tx.preOrder.create({
      data: {
        customerId,
        vendorId: vendor.id,
        status: "PENDING",
        note: input.note?.trim() ?? null,
        totalAmount,
        expiresAt,
        items: {
          create: orderLines,
        },
      },
      include: {
        items: true,
      },
    });
  });

  await notify([vendor.userId], {
    vendorId: vendor.id,
    type: "PREORDER_NEW",
    title: "Pesanan baru masuk",
    body: `Ada titip pesan baru senilai Rp${totalAmount.toLocaleString("id-ID")}.`,
    refId: created.id,
  });

  return created;
}

export async function listPreOrders(
  user: SessionUser,
  page = 1,
  pageSize = 20,
  now = new Date(),
) {
  await expirePendingPreOrders(now);

  const where =
    user.role === "VENDOR"
      ? { vendorId: user.vendorId ?? "__none__" }
      : { customerId: user.id };

  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.preOrder.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      include: {
        vendor: { select: { id: true, businessName: true } },
        customer: { select: { id: true, name: true } },
        items: true,
        review: {
          select: { id: true, rating: true, content: true, imageUrl: true },
        },
      },
    }),
    prisma.preOrder.count({ where }),
  ]);

  return {
    items: items.map((o) => ({
      ...o,
      expiresAt: o.expiresAt.toISOString(),
      respondedAt: o.respondedAt?.toISOString() ?? null,
      completedAt: o.completedAt?.toISOString() ?? null,
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
    })),
    page,
    pageSize,
    total,
  };
}

const STATUS_LABELS: Record<PreOrderStatus, string> = {
  PENDING: "Menunggu",
  ACCEPTED: "Diterima",
  DECLINED: "Ditolak",
  READY: "Siap Diambil",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
};

export async function updatePreOrderStatus(
  user: SessionUser,
  orderId: string,
  input: UpdatePreOrderStatusInput,
  now = new Date(),
) {
  await expirePendingPreOrders(now);

  const existing = await prisma.preOrder.findUnique({
    where: { id: orderId },
    include: {
      vendor: { select: { id: true, userId: true, businessName: true } },
    },
  });

  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Pesanan tidak ditemukan.");
  }

  const isOwner =
    (user.role === "CUSTOMER" && existing.customerId === user.id) ||
    (user.role === "VENDOR" && existing.vendorId === user.vendorId);

  if (!isOwner) {
    throw new AppError(404, "NOT_FOUND", "Pesanan tidak ditemukan.");
  }

  const updated = await prisma.$transaction(async (tx) => {
    await transitionPreOrder(tx, {
      id: existing.id,
      from: existing.status,
      to: input.status,
      actorId: user.id,
      vendorId: user.vendorId,
      role: user.role,
      vendorNote: input.vendorNote,
      now,
    });

    return tx.preOrder.findUnique({
      where: { id: existing.id },
      include: { items: true },
    });
  });

  const targetUserId =
    user.role === "VENDOR" ? existing.customerId : existing.vendor.userId;

  await notify([targetUserId], {
    vendorId: existing.vendorId,
    type: "PREORDER_STATUS",
    title: `Pesanan ${STATUS_LABELS[input.status]}`,
    body: `${existing.vendor.businessName}: status pesanan berubah menjadi ${STATUS_LABELS[input.status]}.`,
    refId: existing.id,
  });

  if (input.status === "COMPLETED" && existing.escrowStatus === "HELD") {
    await notify([existing.vendor.userId], {
      vendorId: existing.vendorId,
      type: "PREORDER_STATUS",
      title: "Dana pesanan dicairkan",
      body: `Pesanan sudah diambil pembeli. Dana Rp${existing.totalAmount.toLocaleString("id-ID")} dicairkan ke lapakmu.`,
      refId: existing.id,
    });
  }

  return updated;
}
