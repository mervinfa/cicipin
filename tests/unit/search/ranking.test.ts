import { describe, expect, it } from "vitest";
import {
  rankSearchCandidates,
  type SearchVendorCandidate,
} from "@/features/search/server/ranking";

const NOW = new Date("2026-12-17T05:00:00Z");
const ORIGIN = { lat: -6.99, lng: 110.42 };

function makeVendor(overrides: Partial<SearchVendorCandidate>): SearchVendorCandidate {
  return {
    id: "v1",
    businessName: "Warung Test",
    category: "JAJANAN_RINGAN",
    mobility: "STATIONARY",
    isOpen: true,
    shareExpiresAt: null,
    photoUrl: null,
    liveLat: null,
    liveLng: null,
    fixedLat: -6.9905,
    fixedLng: 110.4205,
    menuItems: [],
    ...overrides,
  };
}

describe("rankSearchCandidates", () => {
  it("U-RNK-01: places open vendors above closed vendors regardless of keyword/distance", () => {
    const openFar = makeVendor({
      id: "v-open",
      businessName: "Gerobak Jauh",
      isOpen: true,
      fixedLat: -7.01,
      fixedLng: 110.42,
      menuItems: [{ id: "m1", name: "Cilok", price: 5000, tags: [], stockStatus: "HABIS" }],
    });
    const closedNear = makeVendor({
      id: "v-closed",
      businessName: "Cilok Dekat",
      isOpen: false,
      fixedLat: -6.99,
      fixedLng: 110.42,
      menuItems: [{ id: "m2", name: "Cilok", price: 5000, tags: [], stockStatus: "TERSEDIA" }],
    });

    const ranked = rankSearchCandidates([closedNear, openFar], {
      q: "cilok",
      ...ORIGIN,
      radiusM: 5000,
      now: NOW,
    });

    expect(ranked.map((r) => r.vendor.id)).toEqual(["v-open", "v-closed"]);
  });

  it("U-RNK-02: ranks exact menu match higher than tag/partial/businessName match", () => {
    const exactMenu = makeVendor({
      id: "v-exact",
      menuItems: [{ id: "m1", name: "Cilok", price: 5000, tags: [], stockStatus: "TERSEDIA" }],
    });
    const partialMenu = makeVendor({
      id: "v-partial",
      menuItems: [{ id: "m2", name: "Cilok Bumbu Kacang", price: 8000, tags: [], stockStatus: "TERSEDIA" }],
    });

    const ranked = rankSearchCandidates([partialMenu, exactMenu], {
      q: "cilok",
      ...ORIGIN,
      radiusM: 5000,
      now: NOW,
    });

    expect(ranked.map((r) => r.vendor.id)).toEqual(["v-exact", "v-partial"]);
  });

  it("U-RNK-03: applies stock factor TERSEDIA (1.0) > MENIPIS (0.9) > HABIS (0.5)", () => {
    const habis = makeVendor({
      id: "v-habis",
      menuItems: [{ id: "m1", name: "Cilok", price: 5000, tags: [], stockStatus: "HABIS" }],
    });
    const menipis = makeVendor({
      id: "v-menipis",
      menuItems: [{ id: "m2", name: "Cilok", price: 5000, tags: [], stockStatus: "MENIPIS" }],
    });
    const tersedia = makeVendor({
      id: "v-tersedia",
      menuItems: [{ id: "m3", name: "Cilok", price: 5000, tags: [], stockStatus: "TERSEDIA" }],
    });

    const ranked = rankSearchCandidates([habis, menipis, tersedia], {
      q: "cilok",
      ...ORIGIN,
      radiusM: 5000,
      now: NOW,
    });

    expect(ranked.map((r) => r.vendor.id)).toEqual(["v-tersedia", "v-menipis", "v-habis"]);
  });

  it("U-RNK-04: excludes vendors outside radiusM", () => {
    const outside = makeVendor({
      id: "v-out",
      fixedLat: -7.1,
      fixedLng: 110.5,
      menuItems: [{ id: "m1", name: "Cilok", price: 5000, tags: [], stockStatus: "TERSEDIA" }],
    });

    const ranked = rankSearchCandidates([outside], {
      q: "cilok",
      ...ORIGIN,
      radiusM: 5000,
      now: NOW,
    });

    expect(ranked).toHaveLength(0);
  });
});
