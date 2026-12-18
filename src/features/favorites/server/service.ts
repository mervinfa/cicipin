import "server-only";
import type { VendorSummary } from "@/shared/contracts";
import { AppError } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { isEffectivelyOpen } from "@/shared/lib/vendor-status";
import type { FavoritesListQuery } from "../schemas";

export async function listFavoriteVendors(
  userId: string,
  query: FavoritesListQuery,
  now = new Date(),
) {
  const skip = (query.page - 1) * query.pageSize;

  const [rows, total] = await Promise.all([
    prisma.favoriteVendor.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip,
      take: query.pageSize,
      include: {
        vendor: {
          select: {
            id: true,
            businessName: true,
            category: true,
            mobility: true,
            isOpen: true,
            photoUrl: true,
            baseLat: true,
            baseLng: true,
            liveLat: true,
            liveLng: true,
            shareExpiresAt: true,
          },
        },
      },
    }),
    prisma.favoriteVendor.count({ where: { userId } }),
  ]);

  const items: VendorSummary[] = rows.map(({ vendor }) => {
    const open = isEffectivelyOpen(vendor, now);
    const location =
      vendor.mobility === "MOBILE"
        ? open && vendor.liveLat !== null && vendor.liveLng !== null
          ? { lat: vendor.liveLat, lng: vendor.liveLng }
          : null
        : vendor.baseLat !== null && vendor.baseLng !== null
          ? { lat: vendor.baseLat, lng: vendor.baseLng }
          : null;

    return {
      id: vendor.id,
      businessName: vendor.businessName,
      category: vendor.category,
      mobility: vendor.mobility,
      isOpen: open,
      photoUrl: vendor.photoUrl,
      location,
      distanceM: null,
      shareExpiresAt: vendor.shareExpiresAt
        ? vendor.shareExpiresAt.toISOString()
        : null,
    };
  });

  return {
    items,
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}

export async function addFavoriteVendor(userId: string, vendorId: string) {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { id: true },
  });
  if (!vendor) {
    throw new AppError(404, "NOT_FOUND", "UMKM tidak ditemukan.");
  }

  await prisma.favoriteVendor.upsert({
    where: { userId_vendorId: { userId, vendorId } },
    create: { userId, vendorId },
    update: {},
  });

  return { vendorId, favorited: true };
}

export async function removeFavoriteVendor(userId: string, vendorId: string) {
  await prisma.favoriteVendor.deleteMany({
    where: { userId, vendorId },
  });

  return { vendorId, favorited: false };
}
