"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiSuccessResponse, PaginatedList, VendorSummary } from "@/shared/contracts";

export function useFavorites(page = 1, enabled = true) {
  return useQuery({
    queryKey: ["favorites", page],
    enabled,
    retry: false,
    queryFn: async () => {
      const res = await fetch(`/api/favorites?page=${page}&pageSize=20`);
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal memuat daftar favorit.");
      }
      const json = (await res.json()) as ApiSuccessResponse<PaginatedList<VendorSummary>>;
      return json.data;
    },
  });
}

export function useToggleFavorite(vendorId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (nextFavorited: boolean) => {
      const res = await fetch(`/api/vendors/${vendorId}/favorite`, {
        method: nextFavorited ? "PUT" : "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal memperbarui favorit.");
      }
      const json = (await res.json()) as ApiSuccessResponse<{
        vendorId: string;
        favorited: boolean;
      }>;
      return json.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["favorites"] });
    },
  });
}
