"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiSuccessResponse, PaginatedList } from "@/shared/contracts";

export type ThreadItem = {
  id: string;
  content: string;
  imageUrl: string | null;
  distanceM: number;
  createdAt: string;
  authorName: string;
  isOwner: boolean;
  vendor: {
    id: string;
    businessName: string;
    location: { lat: number; lng: number } | null;
    avgRating: number | null;
    reviewCount: number;
  } | null;
  likesCount: number;
  repliesCount: number;
  viewerLiked: boolean;
};

export type ThreadReplyItem = {
  id: string;
  content: string;
  authorName: string;
  createdAt: string;
};

export function useThreads(lat: number, lng: number, page = 1) {
  return useQuery({
    queryKey: ["threads", lat.toFixed(3), lng.toFixed(3), page],
    queryFn: async () => {
      const res = await fetch(
        `/api/threads?lat=${lat}&lng=${lng}&radiusM=5000&page=${page}&pageSize=20`,
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal memuat forum komunitas.");
      }
      const json = (await res.json()) as ApiSuccessResponse<PaginatedList<ThreadItem>>;
      return json.data;
    },
  });
}

export function useCreateThread() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      content: string;
      imageUrl?: string;
      vendorId?: string;
      lat: number;
      lng: number;
    }) => {
      const res = await fetch("/api/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal mengirim postingan.");
      }
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
  });
}

export function useDeleteThread() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (threadId: string) => {
      const res = await fetch(`/api/threads/${threadId}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal menghapus postingan.");
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
  });
}

export function useToggleThreadLike() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ threadId, liked }: { threadId: string; liked: boolean }) => {
      const res = await fetch(`/api/threads/${threadId}/like`, {
        method: liked ? "PUT" : "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal memperbarui suka.");
      }
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
  });
}

export function useThreadReplies(threadId: string | null) {
  return useQuery({
    queryKey: ["thread-replies", threadId],
    enabled: Boolean(threadId),
    queryFn: async () => {
      const res = await fetch(`/api/threads/${threadId}/replies?page=1&pageSize=30`);
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal memuat balasan.");
      }
      const json = (await res.json()) as ApiSuccessResponse<PaginatedList<ThreadReplyItem>>;
      return json.data;
    },
  });
}

export function useCreateThreadReply(threadId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (content: string) => {
      const res = await fetch(`/api/threads/${threadId}/replies`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal mengirim balasan.");
      }
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["thread-replies", threadId] });
      void queryClient.invalidateQueries({ queryKey: ["threads"] });
    },
  });
}
