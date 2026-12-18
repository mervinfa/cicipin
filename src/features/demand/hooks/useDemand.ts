"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiSuccessResponse } from "@/shared/contracts";

export type DemandPinItem = {
  id: string;
  foodQuery: string;
  note: string | null;
  center: { lat: number; lng: number };
  expiresAt: string;
  createdAt: string;
};

export type DemandHeatmapCell = {
  center: { lat: number; lng: number };
  count: number;
  users: number;
  foods?: string[];
};

export type DemandHeatmapResponse = {
  cells: DemandHeatmapCell[];
  topQueries: { foodQuery: string; count: number }[];
  minUsers: number;
};

export function useMyDemandPins(enabled = true) {
  return useQuery({
    queryKey: ["demand-pins", "mine"],
    enabled,
    queryFn: async () => {
      const res = await fetch("/api/demand-pins/mine");
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal memuat Request Jajan.");
      }
      const json = (await res.json()) as ApiSuccessResponse<{ items: DemandPinItem[] }>;
      return json.data.items;
    },
  });
}

export function useCreateDemandPin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      foodQuery: string;
      lat: number;
      lng: number;
      note?: string;
    }) => {
      const res = await fetch("/api/demand-pins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal mengirim Request Jajan.");
      }
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["demand-pins", "mine"] });
      void queryClient.invalidateQueries({ queryKey: ["demand-heatmap"] });
    },
  });
}

export function useDeleteDemandPin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/demand-pins/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal menghapus Request Jajan.");
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["demand-pins", "mine"] });
      void queryClient.invalidateQueries({ queryKey: ["demand-heatmap"] });
    },
  });
}

export function useDemandHeatmap(
  lat: number,
  lng: number,
  radiusM = 3000,
  q = "",
  enabled = true,
) {
  return useQuery({
    queryKey: ["demand-heatmap", lat.toFixed(3), lng.toFixed(3), radiusM, q],
    enabled,
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: String(lat),
        lng: String(lng),
        radiusM: String(radiusM),
      });
      if (q.trim()) params.set("q", q.trim());

      const res = await fetch(`/api/map/demand?${params.toString()}`);
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal memuat heatmap permintaan.");
      }
      const json = (await res.json()) as ApiSuccessResponse<DemandHeatmapResponse>;
      return json.data;
    },
  });
}
