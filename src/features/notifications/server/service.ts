import "server-only";
import { AppError } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import type { NotificationListQuery } from "../schemas";

export async function listNotifications(
  userId: string,
  query: NotificationListQuery,
) {
  const skip = (query.page - 1) * query.pageSize;

  const [items, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip,
      take: query.pageSize,
      select: {
        id: true,
        vendorId: true,
        type: true,
        title: true,
        body: true,
        refId: true,
        readAt: true,
        createdAt: true,
      },
    }),
    prisma.notification.count({ where: { userId } }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);

  return {
    items: items.map((item) => ({
      ...item,
      readAt: item.readAt ? item.readAt.toISOString() : null,
      createdAt: item.createdAt.toISOString(),
    })),
    page: query.page,
    pageSize: query.pageSize,
    total,
    unreadCount,
  };
}

export async function markNotificationRead(
  userId: string,
  notificationId: string,
  now = new Date(),
) {
  const existing = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
    select: { id: true, readAt: true },
  });

  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Notifikasi tidak ditemukan.");
  }

  if (existing.readAt) {
    return { id: existing.id, readAt: existing.readAt.toISOString() };
  }

  const updated = await prisma.notification.update({
    where: { id: existing.id },
    data: { readAt: now },
    select: { id: true, readAt: true },
  });

  return {
    id: updated.id,
    readAt: updated.readAt ? updated.readAt.toISOString() : now.toISOString(),
  };
}

export async function markAllNotificationsRead(userId: string, now = new Date()) {
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: now },
  });

  return { updatedCount: result.count };
}
