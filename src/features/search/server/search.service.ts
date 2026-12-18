import "server-only";
import { prisma } from "@/shared/lib/prisma";
import { boundingBox } from "@/shared/lib/geo";
import { expireStaleShares } from "@/shared/lib/vendor-expiry";
import type { SearchQueryInput } from "../schemas";
import { normalizeQuery, rankSearchCandidates } from "./ranking";

export async function searchVendors(input: SearchQueryInput, now = new Date()) {
  await expireStaleShares(now);

  const bbox = boundingBox({ lat: input.lat, lng: input.lng }, input.radiusM);
  const phrase = normalizeQuery(input.q);
  const tokens = phrase.split(" ").filter(Boolean);

  const mobilityConditions = [];
  if (!input.mobility || input.mobility === "MOBILE") {
    mobilityConditions.push(
      {
        mobility: "MOBILE" as const,
        isOpen: true,
        shareExpiresAt: { gt: now },
        liveLat: { gte: bbox.minLat, lte: bbox.maxLat },
        liveLng: { gte: bbox.minLng, lte: bbox.maxLng },
      },
      {
        mobility: "MOBILE" as const,
        isOpen: false,
      },
    );
  }
  if (!input.mobility || input.mobility === "STATIONARY") {
    mobilityConditions.push({
      mobility: "STATIONARY" as const,
      baseLat: { gte: bbox.minLat, lte: bbox.maxLat },
      baseLng: { gte: bbox.minLng, lte: bbox.maxLng },
    });
  }

  const textConditions = tokens.flatMap((token) => [
    { businessName: { contains: token, mode: "insensitive" as const } },
    {
      menuItems: {
        some: {
          name: { contains: token, mode: "insensitive" as const },
        },
      },
    },
    {
      menuItems: {
        some: {
          tags: { has: token },
        },
      },
    },
  ]);

  const candidates = await prisma.vendor.findMany({
    where: {
      ...(input.category ? { category: input.category } : {}),
      OR: mobilityConditions,
      AND: textConditions.length > 0 ? [{ OR: textConditions }] : [],
    },
    take: 500,
    select: {
      id: true,
      businessName: true,
      category: true,
      mobility: true,
      isOpen: true,
      shareExpiresAt: true,
      photoUrl: true,
      liveLat: true,
      liveLng: true,
      baseLat: true,
      baseLng: true,
      menuItems: {
        select: {
          id: true,
          name: true,
          price: true,
          tags: true,
          stockStatus: true,
        },
      },
    },
  });

  const ranked = rankSearchCandidates(
    candidates.map((c) => ({
      ...c,
      fixedLat: c.baseLat,
      fixedLng: c.baseLng,
    })),
    {
      q: input.q,
      lat: input.lat,
      lng: input.lng,
      radiusM: input.radiusM,
      now,
    },
  );

  const total = ranked.length;
  const start = (input.page - 1) * input.pageSize;
  const items = ranked.slice(start, start + input.pageSize);

  return {
    items,
    page: input.page,
    pageSize: input.pageSize,
    total,
  };
}
