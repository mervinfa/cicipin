"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiSuccessResponse } from "@/shared/contracts";

export type CrowdPinItem = {
  id: string;
  vendorId: string | null;
  vendorName: string | null;
  label: string;
  note: string | null;
  imageUrl: string | null;
  lat: number;
  lng: number;
  presentVotes: number;
  absentVotes: number;
  verified: false;
  expiresAt: string;
  createdAt: string;
};

export function useMapCrowdPins(lat: number, lng: number, radiusM = 5000) {
  return useQuery({
    queryKey: ["crowd-pins", lat.toFixed(3), lng.toFixed(3), radiusM],
    queryFn: async () => {
      const res = await fetch(
        `/api/map/pins?lat=${lat}&lng=${lng}&radiusM=${radiusM}`,
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal memuat laporan warga.");
      }
      const json = (await res.json()) as ApiSuccessResponse<{ items: CrowdPinItem[] }>;
      return json.data.items;
    },
    refetchInterval: 20_000,
    refetchIntervalInBackground: false,
  });
}

export function useCreateCrowdPin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      vendorId?: string;
      label?: string;
      lat: number;
      lng: number;
      note?: string;
      imageUrl?: string;
    }) => {
      const res = await fetch("/api/crowd-pins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal mengirim laporan warga.");
      }
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crowd-pins"] });
    },
  });
}

export function useVoteCrowdPin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ pinId, isPresent }: { pinId: string; isPresent: boolean }) => {
      const res = await fetch(`/api/crowd-pins/${pinId}/vote`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPresent }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal mengirim suara.");
      }
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crowd-pins"] });
    },
  });
}
