"use client";

import { useQuery } from "@tanstack/react-query";
import { haversineMeters, type LatLng } from "@/shared/lib/geo";

type RouteResult = {
  positions: [number, number][];
  distanceM: number;
  durationMin: number;
  isFallback: boolean;
};

export function useRouteToVendor(
  origin: LatLng,
  destination: LatLng | null,
  enabled: boolean,
) {
  return useQuery({
    queryKey: [
      "vendor-route",
      origin.lat.toFixed(4),
      origin.lng.toFixed(4),
      destination?.lat.toFixed(4) ?? "",
      destination?.lng.toFixed(4) ?? "",
    ],
    enabled: enabled && destination !== null,
    staleTime: 60_000,
    queryFn: async (): Promise<RouteResult> => {
      if (!destination) {
        return { positions: [], distanceM: 0, durationMin: 0, isFallback: true };
      }

      const fallbackDist = Math.round(haversineMeters(origin, destination));
      const fallback: RouteResult = {
        positions: [
          [origin.lat, origin.lng],
          [destination.lat, destination.lng],
        ],
        distanceM: fallbackDist,
        durationMin: Math.max(1, Math.round(fallbackDist / 250)),
        isFallback: true,
      };

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 5_000);
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) return fallback;

        const json = (await res.json()) as {
          code?: string;
          routes?: Array<{
            distance?: number;
            duration?: number;
            geometry?: { coordinates?: [number, number][] };
          }>;
        };

        const route = json.routes?.[0];
        const coords = route?.geometry?.coordinates;
        if (json.code !== "Ok" || !coords || coords.length < 2) {
          return fallback;
        }

        return {
          positions: coords.map(([lng, lat]) => [lat, lng]),
          distanceM: Math.round(route.distance ?? fallbackDist),
          durationMin: Math.max(1, Math.round((route.duration ?? 60) / 60)),
          isFallback: false,
        };
      } catch {
        return fallback;
      } finally {
        window.clearTimeout(timeoutId);
      }
    },
  });
}
