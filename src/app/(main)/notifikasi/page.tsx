"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  type NotificationItem,
} from "@/features/notifications";
import { PushPermissionButton } from "@/features/notifications/components/PushPermissionButton";
import { Badge, CraftButton, CraftCard, Skeleton } from "@/shared/ui";
import { ProfileButton } from "@/shared/shell";

function getNotificationHref(item: NotificationItem): string | null {
  if ((item.type === "VENDOR_OPENED" || item.type === "VENDOR_SHARELOC") && item.vendorId) {
    return `/umkm/${item.vendorId}`;
  }
  if (item.type === "PREORDER_NEW" || item.type === "PREORDER_STATUS") {
    return "/pesanan";
  }
  if (item.type === "THREAD_REPLY") {
    return "/komunitas";
  }
  return null;
}

export default function NotificationsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useNotifications(page);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  return (
    <main className="mx-auto max-w-2xl px-4 py-4 pb-24">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-extrabold text-fg">Notifikasi</h1>
          {data && data.unreadCount > 0 ? (
            <Badge className="bg-cyan">{data.unreadCount} baru</Badge>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PushPermissionButton />
          <CraftButton
            type="button"
            variant="secondary"
            isLoading={markAllRead.isPending}
            disabled={!data || data.unreadCount === 0}
            onClick={() => markAllRead.mutate()}
          >
            <CheckCheck size={16} strokeWidth={2} className="mr-1.5" aria-hidden="true" />
            Tandai semua dibaca
          </CraftButton>
          <ProfileButton />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : isError ? (
        <CraftCard className="space-y-3 text-center">
          <p className="text-sm font-semibold text-danger">
            {error instanceof Error ? error.message : "Gagal memuat notifikasi."}
          </p>
          <CraftButton type="button" variant="secondary" onClick={() => void refetch()}>
            Coba lagi
          </CraftButton>
        </CraftCard>
      ) : !data || data.items.length === 0 ? (
        <CraftCard className="flex flex-col items-center gap-2 py-8 text-center">
          <Bell size={24} strokeWidth={2} className="text-muted" aria-hidden="true" />
          <p className="text-sm font-bold text-fg">Belum ada notifikasi</p>
          <p className="text-xs text-muted">
            Kabar pedagang favorit buka dan pembaruan pre-order akan muncul di sini.
          </p>
        </CraftCard>
      ) : (
        <div className="space-y-3">
          {data.items.map((item) => {
            const href = getNotificationHref(item);
            const isUnread = item.readAt === null;
            return (
              <CraftCard
                key={item.id}
                variant={isUnread ? "highlight" : "default"}
                className="flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p
                      className={`text-sm font-extrabold ${
                        isUnread ? "text-ink" : "text-fg"
                      }`}
                    >
                      {item.title}
                    </p>
                    <p
                      className={`mt-0.5 text-sm ${
                        isUnread ? "text-ink" : "text-fg"
                      }`}
                    >
                      {item.body}
                    </p>
                  </div>
                  {isUnread ? <Badge className="bg-cyan shrink-0">Baru</Badge> : null}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-xs text-muted">
                    {new Date(item.createdAt).toLocaleString("id-ID")}
                  </span>
                  <div className="flex items-center gap-2">
                    {href ? (
                      <Link
                        href={href}
                        onClick={() => {
                          if (isUnread) markRead.mutate(item.id);
                        }}
                        className="inline-flex min-h-11 items-center rounded-lg border-2 border-ink bg-white px-3 text-xs font-bold text-ink"
                      >
                        Lihat
                      </Link>
                    ) : null}
                    {isUnread ? (
                      <CraftButton
                        type="button"
                        variant="secondary"
                        disabled={markRead.isPending}
                        onClick={() => markRead.mutate(item.id)}
                      >
                        Tandai dibaca
                      </CraftButton>
                    ) : null}
                  </div>
                </div>
              </CraftCard>
            );
          })}

          {data.total > data.pageSize ? (
            <div className="flex items-center justify-between pt-2">
              <CraftButton
                type="button"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Sebelumnya
              </CraftButton>
              <span className="text-xs font-bold text-muted">
                Halaman {data.page}
              </span>
              <CraftButton
                type="button"
                variant="secondary"
                disabled={data.page * data.pageSize >= data.total}
                onClick={() => setPage((p) => p + 1)}
              >
                Berikutnya
              </CraftButton>
            </div>
          ) : null}
        </div>
      )}
    </main>
  );
}
