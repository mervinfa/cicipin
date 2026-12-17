import "server-only";
import type { NotificationType } from "@prisma/client";
import { prisma } from "@/shared/lib/prisma";
import { NOTIFICATION_COOLDOWN_MS } from "../cooldown";

export type NotifyPayload = {
  vendorId?: string | null;
  type: NotificationType;
  title: string;
  body: string;
  refId?: string | null;
};

/**
 * Mengirim notifikasi ke daftar pengguna. Kegagalan dicatat dan tidak menggagalkan transaksi utama.
 */
export async function notify(
  userIds: string[],
  payload: NotifyPayload,
): Promise<void> {
  const uniqueIds = Array.from(new Set(userIds)).filter(Boolean);
  if (uniqueIds.length === 0) return;

  try {
    await prisma.notification.createMany({
      data: uniqueIds.map((userId) => ({
        userId,
        vendorId: payload.vendorId ?? null,
        type: payload.type,
        title: payload.title,
        body: payload.body,
        refId: payload.refId ?? null,
      })),
    });
  } catch (err) {
    console.error("Gagal membuat notifikasi:", err);
  }
}

/**
 * Memberi tahu pengikut vendor saat lapak buka atau menyalakan Live Radar dengan jeda minimal 30 menit.
 */
export async function notifyFollowers(
  vendorId: string,
  type: NotificationType,
  now = new Date(),
): Promise<void> {
  try {
    const threshold = new Date(now.getTime() - NOTIFICATION_COOLDOWN_MS);

    const updated = await prisma.vendor.updateMany({
      where: {
        id: vendorId,
        OR: [{ lastNotifiedAt: null }, { lastNotifiedAt: { lte: threshold } }],
      },
      data: { lastNotifiedAt: now },
    });

    if (updated.count === 0) return;

    const [vendor, followers] = await Promise.all([
      prisma.vendor.findUnique({
        where: { id: vendorId },
        select: { businessName: true },
      }),
      prisma.favoriteVendor.findMany({
        where: { vendorId },
        select: { userId: true },
      }),
    ]);

    if (!vendor || followers.length === 0) return;

    const isShareLoc = type === "VENDOR_SHARELOC";
    await notify(
      followers.map((f) => f.userId),
      {
        vendorId,
        type,
        title: isShareLoc
          ? `${vendor.businessName} menyalakan Live Radar`
          : `${vendor.businessName} sedang buka`,
        body: isShareLoc
          ? "Pedagang favoritmu mulai berjualan dan membagikan lokasi."
          : "Pedagang favoritmu baru saja membuka lapak.",
        refId: vendorId,
      },
    );
  } catch (err) {
    console.error("Gagal mengirim notifikasi pengikut:", err);
  }
}
