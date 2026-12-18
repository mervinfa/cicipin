import "server-only";
import { notify, notifyFollowers } from "@/features/notifications/server";
import { AppError } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { isValidOwnedImageUrl } from "@/shared/lib/storage";
import { isEffectivelyOpen } from "@/shared/lib/vendor-status";
import type {
  ReplaceScheduleInput,
  StartShareInput,
  UpdateShareLocationInput,
  UpdateVendorInput,
} from "../schemas";

async function safeNotifyFollowers(
  vendorId: string,
  type: "VENDOR_OPENED" | "VENDOR_SHARELOC",
) {
  try {
    await notifyFollowers(vendorId, type);
  } catch (err) {
    console.error("Failed to notify followers:", err);
  }
}

export async function getMyVendor(userId: string, now = new Date()) {
  const vendor = await prisma.vendor.findUnique({
    where: { userId },
    include: {
      schedules: { orderBy: { dayOfWeek: "asc" } },
    },
  });

  if (!vendor) {
    throw new AppError(404, "NOT_FOUND", "Profil usaha tidak ditemukan.");
  }

  return {
    ...vendor,
    isOpen: isEffectivelyOpen(vendor, now),
  };
}

export async function updateMyVendor(userId: string, input: UpdateVendorInput) {
  const existing = await prisma.vendor.findUnique({
    where: { userId },
    select: { id: true, mobility: true },
  });

  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Profil usaha tidak ditemukan.");
  }

  if (input.baseLocation && existing.mobility !== "STATIONARY") {
    throw new AppError(
      422,
      "VALIDATION_ERROR",
      "Pedagang keliling tidak dapat mengatur lokasi tetap.",
    );
  }

  if (input.photoUrl && !isValidOwnedImageUrl(input.photoUrl, userId)) {
    throw new AppError(422, "VALIDATION_ERROR", "URL foto tidak valid.");
  }

  return prisma.vendor.update({
    where: { userId },
    data: {
      ...(input.businessName !== undefined
        ? { businessName: input.businessName.trim() }
        : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() ?? null }
        : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.photoUrl !== undefined ? { photoUrl: input.photoUrl } : {}),
      ...(input.addressNote !== undefined
        ? { addressNote: input.addressNote?.trim() ?? null }
        : {}),
      ...(input.baseLocation !== undefined
        ? {
            baseLat: input.baseLocation.lat,
            baseLng: input.baseLocation.lng,
          }
        : {}),
    },
  });
}

export async function replaceVendorSchedules(
  userId: string,
  input: ReplaceScheduleInput,
) {
  const vendor = await prisma.vendor.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!vendor) {
    throw new AppError(404, "NOT_FOUND", "Profil usaha tidak ditemukan.");
  }

  return prisma.$transaction(async (tx) => {
    await tx.vendorSchedule.deleteMany({ where: { vendorId: vendor.id } });
    if (input.days.length > 0) {
      await tx.vendorSchedule.createMany({
        data: input.days.map((d) => ({
          vendorId: vendor.id,
          dayOfWeek: d.dayOfWeek,
          openTime: d.openTime,
          closeTime: d.closeTime,
        })),
      });
    }
    return tx.vendorSchedule.findMany({
      where: { vendorId: vendor.id },
      orderBy: { dayOfWeek: "asc" },
    });
  });
}

export async function startVendorShare(
  userId: string,
  input: StartShareInput,
  now = new Date(),
) {
  if (input.accuracyM !== undefined && input.accuracyM > 200) {
    throw new AppError(
      422,
      "LOCATION_INACCURATE",
      "Akurasi GPS terlalu rendah (maksimal 200 meter).",
    );
  }

  const vendor = await prisma.vendor.findUnique({
    where: { userId },
    select: { id: true, mobility: true },
  });

  if (!vendor) {
    throw new AppError(404, "NOT_FOUND", "Profil usaha tidak ditemukan.");
  }

  if (vendor.mobility !== "MOBILE") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Shareloc hanya tersedia untuk pedagang keliling.",
    );
  }

  const shareExpiresAt = new Date(
    now.getTime() + input.durationHours * 60 * 60 * 1000,
  );

  const updated = await prisma.vendor.update({
    where: { userId },
    data: {
      isOpen: true,
      liveLat: input.lat,
      liveLng: input.lng,
      liveNote: input.note?.trim() || null,
      locationAt: now,
      shareExpiresAt,
    },
    select: {
      id: true,
      isOpen: true,
      shareExpiresAt: true,
    },
  });

  await safeNotifyFollowers(updated.id, "VENDOR_SHARELOC");

  return {
    isOpen: updated.isOpen,
    shareExpiresAt: updated.shareExpiresAt?.toISOString() ?? null,
  };
}

export async function updateVendorShareLocation(
  userId: string,
  input: UpdateShareLocationInput,
  now = new Date(),
) {
  if (input.accuracyM !== undefined && input.accuracyM > 200) {
    throw new AppError(
      422,
      "LOCATION_INACCURATE",
      "Akurasi GPS terlalu rendah (maksimal 200 meter).",
    );
  }

  const vendor = await prisma.vendor.findUnique({
    where: { userId },
    select: {
      id: true,
      mobility: true,
      isOpen: true,
      shareExpiresAt: true,
    },
  });

  if (!vendor) {
    throw new AppError(404, "NOT_FOUND", "Profil usaha tidak ditemukan.");
  }

  if (vendor.mobility !== "MOBILE") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Pembaruan lokasi live hanya untuk pedagang keliling.",
    );
  }

  if (!isEffectivelyOpen(vendor, now)) {
    throw new AppError(409, "SHARE_INACTIVE", "Shareloc sedang tidak aktif.");
  }

  const updated = await prisma.vendor.update({
    where: { userId },
    data: {
      liveLat: input.lat,
      liveLng: input.lng,
      ...(input.note !== undefined ? { liveNote: input.note.trim() || null } : {}),
      locationAt: now,
    },
    select: {
      locationAt: true,
      shareExpiresAt: true,
    },
  });

  return {
    locationAt: updated.locationAt?.toISOString() ?? null,
    shareExpiresAt: updated.shareExpiresAt?.toISOString() ?? null,
  };
}

async function safeNotifyClosed(vendorId: string, businessName: string) {
  try {
    const followers = await prisma.favoriteVendor.findMany({
      where: { vendorId },
      select: { userId: true },
    });
    if (followers.length === 0) return;
    await notify(
      followers.map((f) => f.userId),
      {
        vendorId,
        type: "VENDOR_OPENED",
        title: `${businessName} tutup`,
        body: "Pedagang favoritmu baru saja menutup lapak.",
        refId: vendorId,
      },
    );
  } catch (err) {
    console.error("Failed to notify followers on close:", err);
  }
}

export async function stopVendorShare(userId: string) {
  const vendor = await prisma.vendor.findUnique({
    where: { userId },
    select: { id: true, mobility: true, businessName: true, isOpen: true },
  });

  if (!vendor) {
    throw new AppError(404, "NOT_FOUND", "Profil usaha tidak ditemukan.");
  }

  if (vendor.mobility !== "MOBILE") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Shareloc hanya tersedia untuk pedagang keliling.",
    );
  }

  await prisma.vendor.update({
    where: { userId },
    data: {
      isOpen: false,
      shareExpiresAt: null,
    },
  });

  if (vendor.isOpen) {
    await safeNotifyClosed(vendor.id, vendor.businessName);
  }

  return { isOpen: false, shareExpiresAt: null };
}

export async function updateStationaryStatus(userId: string, isOpen: boolean) {
  const vendor = await prisma.vendor.findUnique({
    where: { userId },
    select: { id: true, mobility: true, isOpen: true, businessName: true },
  });

  if (!vendor) {
    throw new AppError(404, "NOT_FOUND", "Profil usaha tidak ditemukan.");
  }

  if (vendor.mobility !== "STATIONARY") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Status buka manual hanya untuk pedagang menetap.",
    );
  }

  const updated = await prisma.vendor.update({
    where: { userId },
    data: { isOpen },
    select: { id: true, isOpen: true },
  });

  if (!vendor.isOpen && isOpen) {
    await safeNotifyFollowers(updated.id, "VENDOR_OPENED");
  } else if (vendor.isOpen && !isOpen) {
    await safeNotifyClosed(updated.id, vendor.businessName);
  }

  return { isOpen: updated.isOpen };
}
