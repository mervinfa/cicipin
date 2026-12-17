"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ApiSuccessResponse } from "@/shared/contracts";

export type NotificationItem = {
  id: string;
  vendorId: string | null;
  type: "VENDOR_OPENED" | "VENDOR_SHARELOC" | "THREAD_REPLY" | "PREORDER_NEW" | "PREORDER_STATUS";
  title: string;
  body: string;
  refId: string | null;
  readAt: string | null;
  createdAt: string;
};

type NotificationListResponse = {
  items: NotificationItem[];
  page: number;
  pageSize: number;
  total: number;
  unreadCount: number;
};

async function fetchNotifications(page: number): Promise<NotificationListResponse> {
  const res = await fetch(`/api/notifications?page=${page}&pageSize=20`);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error?.message ?? "Gagal memuat notifikasi.");
  }
  const json = (await res.json()) as ApiSuccessResponse<NotificationListResponse>;
  return json.data;
}

export function useNotifications(page = 1) {
  return useQuery({
    queryKey: ["notifications", page],
    queryFn: () => fetchNotifications(page),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal menandai notifikasi.");
      }
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/notifications/read-all", { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error?.message ?? "Gagal menandai semua notifikasi.");
      }
      return res.json();
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
