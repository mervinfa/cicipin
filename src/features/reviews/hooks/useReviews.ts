"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiSuccessResponse } from "@/shared/contracts";

export type ReviewItem = {
  id: string;
  rating: number;
  content: string;
  imageUrl: string | null;
  authorName: string;
  verified: true;
  createdAt: string;
};

type VendorReviewsResponse = {
  items: ReviewItem[];
  averageRating: number | null;
  page: number;
  pageSize: number;
  total: number;
};

export function useVendorReviews(vendorId: string, page = 1) {
  return useQuery({
    queryKey: ["vendor-reviews", vendorId, page],
    enabled: Boolean(vendorId),
    queryFn: async () => {
      const res = await fetch(
        `/api/vendors/${vendorId}/reviews?page=${page}&pageSize=20`,
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal memuat ulasan.");
      }
      const json = (await res.json()) as ApiSuccessResponse<VendorReviewsResponse>;
      return json.data;
    },
  });
}

export function useCreateReview(vendorId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      preOrderId: string;
      rating: number;
      content: string;
      imageUrl?: string;
    }) => {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal mengirim ulasan.");
      }
      return res.json();
    },
    onSuccess: () => {
      if (vendorId) {
        void queryClient.invalidateQueries({ queryKey: ["vendor-reviews", vendorId] });
      } else {
        void queryClient.invalidateQueries({ queryKey: ["vendor-reviews"] });
      }
      void queryClient.invalidateQueries({ queryKey: ["preorders"] });
    },
  });
}

export function useUpdateReview(vendorId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      reviewId,
      ...payload
    }: {
      reviewId: string;
      rating: number;
      content: string;
      imageUrl?: string | null;
    }) => {
      const res = await fetch(`/api/reviews/${reviewId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal memperbarui ulasan.");
      }
      return res.json();
    },
    onSuccess: () => {
      if (vendorId) {
        void queryClient.invalidateQueries({ queryKey: ["vendor-reviews", vendorId] });
      } else {
        void queryClient.invalidateQueries({ queryKey: ["vendor-reviews"] });
      }
      void queryClient.invalidateQueries({ queryKey: ["preorders"] });
    },
  });
}
