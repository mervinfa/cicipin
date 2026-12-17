"use client";

import { useEffect, useMemo, useState } from "react";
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
  const radiusM = params.radiusM ?? 10000;
  const latKey = params.center.lat.toFixed(2);
  const lngKey = params.center.lng.toFixed(2);

  const query = useQuery({
    queryKey: [
      "map-vendors",
      latKey,
      lngKey,
      radiusM,
      params.category ?? "ALL",
      params.openOnly ?? false,
    ],
    queryFn: async () => {
      const sp = new URLSearchParams({
        lat: String(params.center.lat),
        lng: String(params.center.lng),
        radiusM: String(radiusM),
      });
      if (params.category) sp.set("category", params.category);
      if (params.openOnly) sp.set("openOnly", "true");

      const res = await fetch(`/api/map/vendors?${sp.toString()}`);
      if (!res.ok) {
        throw new Error("Gagal memuat data peta.");
      }
      return (await res.json()) as MapVendorsPayload;
    },
    staleTime: 25_000,
    refetchInterval: 20_000,
    placeholderData: (prev) => prev,
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 15_000);
    return () => window.clearInterval(id);
  }, []);

  const vendors = useMemo(() => {
    const serverOffsetMs = query.data?.serverTime
      ? Date.parse(query.data.serverTime) - query.dataUpdatedAt
      : 0;
    const correctedNowMs = nowMs + serverOffsetMs;

    return (query.data?.data.items ?? [])
      .map((v) => {
        if (v.mobility === "MOBILE" && v.shareExpiresAt) {
          const stillOpen = Date.parse(v.shareExpiresAt) > correctedNowMs;
          return stillOpen ? v : { ...v, isOpen: false };
        }
        return v;
      })
      .filter((v) => (params.openOnly ? v.isOpen : true));
  }, [query.data, query.dataUpdatedAt, nowMs, params.openOnly]);

  return {
    vendors,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
