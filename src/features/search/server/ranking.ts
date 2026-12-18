import type { FoodCategory, MobilityType, StockStatus, VendorSummary } from "@/shared/contracts";
import { haversineMeters } from "@/shared/lib/geo";
import { isEffectivelyOpen } from "@/shared/lib/vendor-status";

export type SearchMenuItemCandidate = {
  id: string;
  name: string;
  price: number;
  tags: string[];
  stockStatus: StockStatus;
};

export type SearchVendorCandidate = {
  id: string;
  businessName: string;
  category: FoodCategory;
  mobility: MobilityType;
  isOpen: boolean;
  shareExpiresAt: Date | null;
  photoUrl: string | null;
  liveLat: number | null;
  liveLng: number | null;
  fixedLat: number | null;
  fixedLng: number | null;
  menuItems: SearchMenuItemCandidate[];
};

export type RankedSearchResult = {
  vendor: VendorSummary;
  matchedItems: {
    id: string;
    name: string;
    price: number;
    stockStatus: StockStatus;
  }[];
  score: number;
};

const STOCK_FACTOR: Record<StockStatus, number> = {
  TERSEDIA: 1.0,
  MENIPIS: 0.9,
  HABIS: 0.5,
};

export function normalizeQuery(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, " ");
}

function getVendorLocation(v: SearchVendorCandidate): { lat: number; lng: number } | null {
  if (v.mobility === "MOBILE") {
    if (v.liveLat !== null && v.liveLng !== null) {
      return { lat: v.liveLat, lng: v.liveLng };
    }
    return null;
  }
  if (v.fixedLat !== null && v.fixedLng !== null) {
    return { lat: v.fixedLat, lng: v.fixedLng };
  }
  return null;
}

export function rankSearchCandidates(
  candidates: SearchVendorCandidate[],
  params: { q: string; lat: number; lng: number; radiusM: number; now: Date },
): RankedSearchResult[] {
  const phrase = normalizeQuery(params.q);
  if (!phrase) return [];
  const tokens = phrase.split(" ").filter(Boolean);
  if (tokens.length === 0) return [];

  const origin = { lat: params.lat, lng: params.lng };
  const results: RankedSearchResult[] = [];

  for (const v of candidates) {
    const loc = getVendorLocation(v);
    if (!loc && v.mobility === "STATIONARY") continue;

    const distanceM = loc ? Math.round(haversineMeters(origin, loc)) : null;
    if (distanceM !== null && distanceM > params.radiusM) continue;

    const effectivelyOpen = isEffectivelyOpen(
      { mobility: v.mobility, isOpen: v.isOpen, shareExpiresAt: v.shareExpiresAt },
      params.now,
    );

    // Exact phrase match against any menu item name
    const exactPhraseItems = v.menuItems.filter(
      (m) => normalizeQuery(m.name) === phrase,
    );

    const tokenScores: number[] = [];
    let allTokensMatched = true;
    const matchedItemMap = new Map<string, { item: SearchMenuItemCandidate; score: number }>();

    for (const token of tokens) {
      let bestTokenScore = 0;

      if (v.businessName.toLowerCase().includes(token)) {
        bestTokenScore = Math.max(bestTokenScore, 0.6);
      }

      for (const item of v.menuItems) {
        const lowerName = item.name.toLowerCase();
        const exactTag = item.tags.some((t) => t.toLowerCase() === token);

        let itemScore = 0;
        if (exactTag) {
          itemScore = Math.max(itemScore, 0.85);
        }
        if (lowerName.includes(token)) {
          itemScore = Math.max(itemScore, 0.7);
        }

        if (itemScore > 0) {
          bestTokenScore = Math.max(bestTokenScore, itemScore);
          const prev = matchedItemMap.get(item.id);
          if (!prev || itemScore > prev.score) {
            matchedItemMap.set(item.id, { item, score: itemScore });
          }
        }
      }

      if (bestTokenScore === 0) {
        allTokensMatched = false;
        break;
      }
      tokenScores.push(bestTokenScore);
    }

    if (!allTokensMatched) continue;

    let keywordScore =
      exactPhraseItems.length > 0
        ? 1.0
        : tokenScores.reduce((acc, s) => acc + s, 0) / tokenScores.length;

    // Apply stock factor from best matched menu item (businessName-only match has no stock penalty)
    if (exactPhraseItems.length > 0) {
      const bestStockFactor = Math.max(
        ...exactPhraseItems.map((m) => STOCK_FACTOR[m.stockStatus]),
      );
      keywordScore *= bestStockFactor;
    } else if (matchedItemMap.size > 0) {
      let bestItemScore = -1;
      let bestFactor = 1.0;
      for (const entry of matchedItemMap.values()) {
        if (
          entry.score > bestItemScore ||
          (entry.score === bestItemScore && STOCK_FACTOR[entry.item.stockStatus] > bestFactor)
        ) {
          bestItemScore = entry.score;
          bestFactor = STOCK_FACTOR[entry.item.stockStatus];
        }
      }
      keywordScore *= bestFactor;
    }

    const distanceScore =
      distanceM !== null ? Math.max(0, 1 - distanceM / params.radiusM) : 0;
    const totalScore =
      (effectivelyOpen ? 100 : 0) + 50 * keywordScore + 40 * distanceScore;

    const matchedItems = (
      exactPhraseItems.length > 0
        ? exactPhraseItems
        : Array.from(matchedItemMap.values()).map((e) => e.item)
    ).map((m) => ({
      id: m.id,
      name: m.name,
      price: m.price,
      stockStatus: m.stockStatus,
    }));

    results.push({
      vendor: {
        id: v.id,
        businessName: v.businessName,
        category: v.category,
        mobility: v.mobility,
        isOpen: effectivelyOpen,
        photoUrl: v.photoUrl,
        location: loc,
        distanceM,
        shareExpiresAt: v.shareExpiresAt ? v.shareExpiresAt.toISOString() : null,
      },
      matchedItems,
      score: Number(totalScore.toFixed(2)),
    });
  }

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const distA = a.vendor.distanceM ?? Number.MAX_SAFE_INTEGER;
    const distB = b.vendor.distanceM ?? Number.MAX_SAFE_INTEGER;
    if (distA !== distB) return distA - distB;
    return a.vendor.id.localeCompare(b.vendor.id);
  });

  return results;
}
