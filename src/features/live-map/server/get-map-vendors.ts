import "server-only";
import type { VendorSummary } from "@/shared/contracts";
import { boundingBox, haversineMeters } from "@/shared/lib/geo";
import { prisma } from "@/shared/lib/prisma";
import { expireStaleShares } from "@/shared/lib/vendor-expiry";
import { isEffectivelyOpen } from "@/shared/lib/vendor-status";
import type { MapQueryInput } from "../schemas";

export async function getMapVendors(
  input: MapQueryInput,
  now = new Date(),
): Promise<VendorSummary[]> {
  await expireStaleShares(now);

  const center = { lat: input.lat, lng: input.lng };
  const box = boundingBox(center, input.radiusM);

  const candidates = await prisma.vendor.findMany({
    where: {
      ...(input.category ? { category: input.category } : {}),
      OR: [
        {
          mobility: "STATIONARY",
          ...(input.openOnly ? { isOpen: true } : {}),
          baseLat: { gte: box.minLat, lte: box.maxLat },
          baseLng: { gte: box.minLng, lte: box.maxLng },
        },
        {
          mobility: "MOBILE",
          ...(input.openOnly
            ? { isOpen: true, shareExpiresAt: { gt: now } }
            : {}),
          liveLat: { gte: box.minLat, lte: box.maxLat },
          liveLng: { gte: box.minLng, lte: box.maxLng },
        },
      ],
    },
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
    take: 300,
  });

  const results: VendorSummary[] = [];

  for (const v of candidates) {
    const effectivelyOpen = isEffectivelyOpen(v, now);
    if (input.openOnly && !effectivelyOpen) continue;

    const lat = v.mobility === "MOBILE" ? v.liveLat : v.baseLat;
    const lng = v.mobility === "MOBILE" ? v.liveLng : v.baseLng;
    if (lat === null || lng === null) continue;

    const distanceM = Math.round(haversineMeters(center, { lat, lng }));
    if (distanceM > input.radiusM) continue;

    results.push({
      id: v.id,
      businessName: v.businessName,
      category: v.category,
      mobility: v.mobility,
      isOpen: effectivelyOpen,
      photoUrl: v.photoUrl,
      location: { lat, lng },
      distanceM,
      shareExpiresAt: v.shareExpiresAt?.toISOString() ?? null,
    });
  }

  results.sort((a, b) => (a.distanceM ?? 0) - (b.distanceM ?? 0));
  return results.slice(0, 100);
}
