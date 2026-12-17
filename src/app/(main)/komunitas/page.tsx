"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Heart, MapPin, MessageCircle, MessagesSquare, Navigation, Trash2 } from "lucide-react";
import { useUserLocation } from "@/features/live-map";
import {
  useCreateThread,
  useCreateThreadReply,
  useDeleteThread,
  useThreadReplies,
  useThreads,
  useToggleThreadLike,
  type ThreadItem,
} from "@/features/threads";
import { Badge, BottomSheet, CraftButton, CraftCard, Skeleton } from "@/shared/ui";

const DEFAULT_CENTER = { lat: -6.9932, lng: 110.4203 };

function ReplySheet({
  thread,
  onClose,
}: {
  thread: ThreadItem | null;
  onClose: () => void;
}) {
  const [replyText, setReplyText] = useState("");
  const repliesQuery = useThreadReplies(thread?.id ?? null);
  const createReply = useCreateThreadReply(thread?.id ?? "");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!thread || !replyText.trim()) return;
    createReply.mutate(replyText.trim(), {
      onSuccess: () => setReplyText(""),
    });
  };

  return (
    <BottomSheet
      open={Boolean(thread)}
      onClose={onClose}
      title={thread ? `Balasan untuk ${thread.authorName}` : "Balasan"}
    >
      {thread ? (
        <div className="space-y-4">
          <p className="rounded-lg border-2 border-ink bg-lemon p-3 text-sm text-ink">
            {thread.content}
          </p>

          <form onSubmit={handleSubmit} className="space-y-2">
            <label htmlFor="reply-input" className="block text-xs font-bold text-ink">
              Tulis balasan (maks. 200 karakter)
            </label>
            <textarea
              id="reply-input"
              maxLength={200}
              rows={2}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Tulis balasan singkat..."
              className="w-full rounded-lg border-2 border-ink bg-white p-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            />
            {createReply.isError ? (
              <p className="text-xs font-semibold text-danger">
                {createReply.error instanceof Error
                  ? createReply.error.message
                  : "Gagal mengirim balasan."}
              </p>
            ) : null}
            <CraftButton
              type="submit"
              isLoading={createReply.isPending}
              disabled={!replyText.trim()}
            >
              Kirim Balasan
            </CraftButton>
          </form>

          <div className="space-y-2">
            {repliesQuery.isLoading ? (
              <Skeleton className="h-16 w-full" />
            ) : repliesQuery.isError ? (
              <p className="text-xs font-semibold text-danger">Gagal memuat balasan.</p>
            ) : !repliesQuery.data || repliesQuery.data.items.length === 0 ? (
              <p className="text-xs text-muted">Belum ada balasan.</p>
            ) : (
              repliesQuery.data.items.map((reply) => (
                <div
                  key={reply.id}
                  className="rounded-lg border-2 border-ink bg-base p-2.5 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-ink">{reply.authorName}</span>
                    <span className="text-[11px] text-muted">
                      {new Date(reply.createdAt).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <p className="mt-1 text-ink">{reply.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}
    </BottomSheet>
  );
}

export default function CommunityPage() {
  const { location, status: locationStatus, requestLocation } = useUserLocation();
  const activeCenter = location ?? DEFAULT_CENTER;
  const [page, setPage] = useState(1);
  const [content, setContent] = useState("");
  const [selectedThread, setSelectedThread] = useState<ThreadItem | null>(null);

  const threadsQuery = useThreads(activeCenter.lat, activeCenter.lng, page);
  const createThread = useCreateThread();
  const deleteThread = useDeleteThread();
  const toggleLike = useToggleThreadLike();

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    if (!content.trim()) return;
    createThread.mutate(
      {
        content: content.trim(),
        lat: activeCenter.lat,
        lng: activeCenter.lng,
      },
      {
        onSuccess: () => setContent(""),
      },
    );
  };

  return (
    <main className="mx-auto max-w-2xl px-4 py-4 pb-24">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-ink">Forum Komunitas</h1>
          <p className="text-xs text-muted">
            Kabar jajanan terdekat dalam 72 jam terakhir
          </p>
        </div>
        <CraftButton type="button" variant="accent" onClick={requestLocation}>
          <MapPin size={16} strokeWidth={2} className="mr-1.5" aria-hidden="true" />
          {locationStatus === "granted" ? "Lokasi Aktif" : "Gunakan Lokasi"}
        </CraftButton>
      </div>

      <CraftCard className="mb-4">
        <form onSubmit={handleCreate} className="space-y-2.5">
          <label htmlFor="thread-content" className="block text-sm font-bold text-ink">
            Bagikan kabar jajanan di sekitarmu
          </label>
          <textarea
            id="thread-content"
            maxLength={500}
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Contoh: Abang cilok mangkal di depan gerbang barat, stok masih banyak."
            className="w-full rounded-lg border-2 border-ink bg-white p-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          />
          {createThread.isError ? (
            <p className="text-xs font-semibold text-danger">
              {createThread.error instanceof Error
                ? createThread.error.message
                : "Gagal mengirim postingan."}
            </p>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">{content.length}/500</span>
            <CraftButton
              type="submit"
              isLoading={createThread.isPending}
              disabled={!content.trim()}
            >
              Kirim Kabar
            </CraftButton>
          </div>
        </form>
      </CraftCard>

      {threadsQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : threadsQuery.isError ? (
        <CraftCard className="space-y-3 text-center">
          <p className="text-sm font-semibold text-danger">
            {threadsQuery.error instanceof Error
              ? threadsQuery.error.message
              : "Gagal memuat forum komunitas."}
          </p>
          <CraftButton
            type="button"
            variant="secondary"
            onClick={() => void threadsQuery.refetch()}
          >
            Coba lagi
          </CraftButton>
        </CraftCard>
      ) : !threadsQuery.data || threadsQuery.data.items.length === 0 ? (
        <CraftCard className="flex flex-col items-center gap-2 py-8 text-center">
          <MessagesSquare size={24} strokeWidth={2} className="text-muted" aria-hidden="true" />
          <p className="text-sm font-bold text-ink">Belum ada kabar di sekitar sini</p>
          <p className="text-xs text-muted">
            Jadilah yang pertama membagikan informasi jajanan dalam 72 jam terakhir.
          </p>
        </CraftCard>
      ) : (
        <div className="space-y-3">
          {threadsQuery.data.items.map((thread) => (
            <CraftCard key={thread.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold text-ink">{thread.authorName}</p>
                  <p className="text-xs text-muted">
                    Sekitar {thread.distanceM} m ·{" "}
                    {new Date(thread.createdAt).toLocaleString("id-ID")}
                  </p>
                </div>
                {thread.isOwner ? (
                  <button
                    type="button"
                    aria-label="Hapus postingan"
                    disabled={deleteThread.isPending}
                    onClick={() => deleteThread.mutate(thread.id)}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border-2 border-ink bg-white text-danger"
                  >
                    <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <p className="whitespace-pre-line text-sm text-ink">{thread.content}</p>

              {thread.vendor ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border-2 border-ink bg-base p-2.5">
                  <Link
                    href={`/umkm/${thread.vendor.id}`}
                    className="text-xs font-extrabold text-ink underline-offset-2 hover:underline"
                  >
                    {thread.vendor.businessName}
                  </Link>
                  {thread.vendor.location ? (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${thread.vendor.location.lat},${thread.vendor.location.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 rounded-lg border-2 border-ink bg-cyan px-2.5 text-xs font-bold text-ink"
                    >
                      <Navigation size={14} strokeWidth={2} aria-hidden="true" />
                      Arahkan
                    </a>
                  ) : (
                    <Badge className="bg-white text-muted">Lokasi nonaktif</Badge>
                  )}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    toggleLike.mutate({
                      threadId: thread.id,
                      liked: !thread.viewerLiked,
                    })
                  }
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border-2 border-ink px-3 text-xs font-bold text-ink transition-transform duration-150 active:scale-110 ${
                    thread.viewerLiked ? "bg-pink" : "bg-white"
                  }`}
                >
                  <Heart
                    size={16}
                    strokeWidth={2}
                    className={thread.viewerLiked ? "fill-ink" : ""}
                    aria-hidden="true"
                  />
                  <span>{thread.likesCount} Suka</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedThread(thread)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border-2 border-ink bg-white px-3 text-xs font-bold text-ink"
                >
                  <MessageCircle size={16} strokeWidth={2} aria-hidden="true" />
                  <span>{thread.repliesCount} Balasan</span>
                </button>
              </div>
            </CraftCard>
          ))}

          {threadsQuery.data.total > threadsQuery.data.pageSize ? (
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
                Halaman {threadsQuery.data.page}
              </span>
              <CraftButton
                type="button"
                variant="secondary"
                disabled={threadsQuery.data.page * threadsQuery.data.pageSize >= threadsQuery.data.total}
                onClick={() => setPage((p) => p + 1)}
              >
                Berikutnya
              </CraftButton>
            </div>
          ) : null}
        </div>
      )}

      <ReplySheet thread={selectedThread} onClose={() => setSelectedThread(null)} />
    </main>
  );
}
