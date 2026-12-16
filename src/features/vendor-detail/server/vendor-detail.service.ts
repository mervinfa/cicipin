import "server-only";
import { prisma } from "@/shared/lib/prisma";
import { AppError } from "@/shared/lib/http";
import { haversineMeters } from "@/shared/lib/geo";
import { isEffectivelyOpen } from "@/shared/lib/vendor-status";
import { expireStaleShares } from "@/shared/lib/vendor-expiry";

export async function getVendorDetail(
  id: string,
  coords?: { lat: number; lng: number },
  now = new Date(),
) {
  await expireStaleShares(now);

  const vendor = await prisma.vendor.findUnique({
    where: { id },
    select: {
      id: true,
      businessName: true,
      description: true,
      category: true,
      mobility: true,
      isOpen: true,
      shareExpiresAt: true,
      photoUrl: true,
      liveLat: true,
      liveLng: true,
      fixedLat: true,
      fixedLng: true,
      addressText: true,
      menuItems: {
        orderBy: [{ stockStatus: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          imageUrl: true,
          tags: true,
          stockStatus: true,
        },
      },
      schedules: {
        orderBy: { dayOfWeek: "asc" },
        select: {
          dayOfWeek: true,
          openTime: true,
          closeTime: true,
        },
      },
      reviews: {
        select: { rating: true },
      },
    },
  });

  if (!vendor) {
    throw new AppError(404, "NOT_FOUND", "UMKM tidak ditemukan.");
  }

  const effectivelyOpen = isEffectivelyOpen(
    {
      mobility: vendor.mobility,
      isOpen: vendor.isOpen,
      shareExpiresAt: vendor.shareExpiresAt,
    },
    now,
  );

  let location: { lat: number; lng: number } | null = null;
  if (vendor.mobility === "MOBILE") {
    if (effectivelyOpen && vendor.liveLat !== null && vendor.liveLng !== null) {
      location = { lat: vendor.liveLat, lng: vendor.liveLng };
    }
  } else if (vendor.fixedLat !== null && vendor.fixedLng !== null) {
    location = { lat: vendor.fixedLat, lng: vendor.fixedLng };
  }

  const distanceM =
    coords && location ? Math.round(haversineMeters(coords, location)) : null;

  const reviewCount = vendor.reviews.length;
  const averageRating =
    reviewCount > 0
      ? Number(
          (
            vendor.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
          ).toFixed(1),
        )
      : null;

  return {
    id: vendor.id,
    businessName: vendor.businessName,
    description: vendor.description,
    category: vendor.category,
    mobility: vendor.mobility,
    isOpen: effectivelyOpen,
    photoUrl: vendor.photoUrl,
    addressText: vendor.addressText,
    location,
    distanceM,
    shareExpiresAt: vendor.shareExpiresAt ? vendor.shareExpiresAt.toISOString() : null,
    averageRating,
    reviewCount,
    menuItems: vendor.menuItems,
    schedules: vendor.schedules,
  };
}
