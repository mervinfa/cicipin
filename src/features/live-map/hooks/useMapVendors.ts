"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { FoodCategory, VendorSummary } from "@/shared/contracts";
import type { LatLng } from "@/shared/lib/geo";

type MapVendorsPayload = {
  data: { items: VendorSummary[] };
  serverTime: string;
};

export function useMapVendors(params: {
  center: LatLng;
  radiusM?: number;
  category?: FoodCategory;
  openOnly?: boolean;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const query = useQuery({
    queryKey: [
      "map-vendors",
      params.center.lat.toFixed(4),
      params.center.lng.toFixed(4),
      params.radiusM ?? 5000,
      params.category ?? "ALL",
      params.openOnly ?? false,
    ],
    queryFn: async () => {
      const sp = new URLSearchParams({
        lat: String(params.center.lat),
        lng: String(params.center.lng),
        radiusM: String(params.radiusM ?? 5000),
      });
      if (params.category) sp.set("category", params.category);
      if (params.openOnly) sp.set("openOnly", "true");

      const res = await fetch(`/api/map/vendors?${sp.toString()}`);
      if (!res.ok) {
        throw new Error("Gagal memuat data peta.");
      }
      return (await res.json()) as MapVendorsPayload;
    },
    refetchInterval: 20_000,
    placeholderData: (prev) => prev,
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 10_000);
    return () => window.clearInterval(id);
  }, []);

  const serverOffsetMs = query.data?.serverTime
    ? Date.parse(query.data.serverTime) - query.dataUpdatedAt
    : 0;
  const correctedNowMs = nowMs + serverOffsetMs;

  const vendors = (query.data?.data.items ?? []).filter((v) => {
    if (v.mobility === "MOBILE" && v.shareExpiresAt) {
      return Date.parse(v.shareExpiresAt) > correctedNowMs;
    }
    return true;
  });

  return {
    vendors,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
