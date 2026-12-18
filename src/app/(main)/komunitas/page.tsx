"use client";

import Link from "next/link";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Heart,
  ImagePlus,
  MapPin,
  MessageCircle,
  MessagesSquare,
  Navigation,
  Star,
  Store,
  Trash2,
  User,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useMe } from "@/features/auth";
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
import {
  Badge,
  BottomSheet,
  CraftButton,
  CraftCard,
  Logo,
  Skeleton,
} from "@/shared/ui";
import { ProfileButton } from "@/shared/shell";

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
          <p className="rounded-xl border border-line bg-lemon p-3 text-sm text-ink">
            {thread.content}
          </p>

          <form onSubmit={handleSubmit} className="space-y-2">
            <label htmlFor="reply-input" className="block text-xs font-bold text-fg">
              Tulis balasan (maks. 200 karakter)
            </label>
            <textarea
              id="reply-input"
              maxLength={200}
              rows={2}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Tulis balasan singkat..."
              className="w-full rounded-xl border border-line bg-card p-2.5 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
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
                  className="rounded-xl border border-line bg-base p-2.5 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-fg">{reply.authorName}</span>
                    <span className="text-[11px] text-muted">
                      {new Date(reply.createdAt).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <p className="mt-1 text-fg">{reply.content}</p>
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
  const { data: me } = useMe();
  const { location, status: locationStatus, requestLocation } = useUserLocation(true);
  const activeCenter = location ?? DEFAULT_CENTER;
  const [page, setPage] = useState(1);
  const [content, setContent] = useState("");
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [vendorSearch, setVendorSearch] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedThread, setSelectedThread] = useState<ThreadItem | null>(null);
  const [visibleCount, setVisibleCount] = useState<number | null>(null);

  const vendorOptionsQuery = useQuery({
    queryKey: ["threads-vendor-options"],
    queryFn: async () => {
      const res = await fetch("/api/threads/vendors");
      if (!res.ok) return [] as { id: string; businessName: string; isOpen: boolean }[];
      const json = (await res.json()) as {
        data?: { items: { id: string; businessName: string; isOpen: boolean }[] };
      };
      return json.data?.items ?? [];
    },
  });
  const availableVendors = (vendorOptionsQuery.data ?? []).filter((v) =>
    me?.role === "VENDOR" ? v.id === me.vendor?.id : true,
  );
  const selectedVendorObj = availableVendors.find((v) => v.id === selectedVendorId) ?? null;
  const filteredVendorTags = availableVendors
    .filter((v) =>
      vendorSearch.trim()
        ? v.businessName.toLowerCase().includes(vendorSearch.trim().toLowerCase())
        : true,
    )
    .slice(0, 6);

  const threadsQuery = useThreads(activeCenter.lat, activeCenter.lng, page);
  const createThread = useCreateThread();
  const deleteThread = useDeleteThread();
  const toggleLike = useToggleThreadLike();

  const totalItems = threadsQuery.data?.items.length ?? 0;

  useEffect(() => {
    if (visibleCount === null && totalItems > 0) {
      setVisibleCount(totalItems);
    }
  }, [visibleCount, totalItems]);

  const pendingNewCount =
    visibleCount !== null && totalItems > visibleCount
      ? totalItems - visibleCount
      : 0;

  async function handleUploadImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", "THREAD");

      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        data?: { url?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.url) {
        setUploadError(json.error?.message ?? "Gagal mengunggah gambar.");
        return;
      }
      setImageUrl(json.data.url);
    } catch {
      setUploadError("Gagal mengunggah gambar.");
    } finally {
      setUploadingImage(false);
    }
  }

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    if (!content.trim()) return;
    createThread.mutate(
      {
        content: content.trim(),
        ...(selectedVendorId ? { vendorId: selectedVendorId } : {}),
        ...(imageUrl ? { imageUrl } : {}),
        lat: activeCenter.lat,
        lng: activeCenter.lng,
      },
      {
        onSuccess: () => {
          setContent("");
          setSelectedVendorId("");
          setVendorSearch("");
          setImageUrl(null);
          setVisibleCount((prev) => (prev !== null ? prev + 1 : 1));
        },
      },
    );
  };

  const displayedThreads =
    visibleCount !== null
      ? (threadsQuery.data?.items ?? []).slice(0, visibleCount)
      : (threadsQuery.data?.items ?? []);

  return (
    <main className="mx-auto flex h-[calc(100dvh-5rem)] max-w-2xl flex-col overflow-hidden px-4 pt-4 md:h-[100dvh]">
      <header className="mb-3 flex shrink-0 items-center justify-between gap-2 border-b border-line pb-3">
        <Link href="/" aria-label="Kembali ke Peta">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          {(locationStatus === "denied" || locationStatus === "error") && (
            <CraftButton type="button" variant="accent" onClick={requestLocation}>
              <MapPin size={16} strokeWidth={2} className="mr-1.5" aria-hidden="true" />
              Gunakan Lokasi
            </CraftButton>
          )}
          <ProfileButton />
        </div>
      </header>

      {/* Composer bergaya Twitter / X */}
      <CraftCard className="mb-3 shrink-0">
        <form onSubmit={handleCreate} className="flex gap-3">
          <div className="size-11 shrink-0 overflow-hidden rounded-full border border-line bg-cyan">
            {me?.vendor?.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={me.vendor.photoUrl}
                alt={me.name}
                className="h-full w-full object-cover"
              />
            ) : me ? (
              <span className="flex h-full w-full items-center justify-center text-sm font-extrabold text-ink">
                {me.name.slice(0, 1).toUpperCase()}
              </span>
            ) : (
              <span className="flex h-full w-full items-center justify-center text-ink">
                <User size={18} strokeWidth={2} aria-hidden="true" />
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <textarea
              id="thread-content"
              maxLength={500}
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Apa yang sedang terjadi?"
              aria-label="Apa yang sedang terjadi?"
              className="w-full resize-none bg-transparent text-base font-medium text-fg placeholder:text-muted focus:outline-none"
            />

            {availableVendors.length > 0 && (
              <div className="space-y-1.5">
                {selectedVendorObj ? (
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cyan px-3 py-1 text-xs font-extrabold text-ink">
                      <Store size={13} strokeWidth={2} aria-hidden="true" />
                      {selectedVendorObj.businessName} (
                      {selectedVendorObj.isOpen ? "Buka" : "Tutup"})
                      <button
                        type="button"
                        aria-label="Hapus tautan pedagang"
                        onClick={() => setSelectedVendorId("")}
                        className="ml-0.5 inline-flex size-4 items-center justify-center rounded-full bg-white/80 text-ink"
                      >
                        <X size={11} strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </span>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      value={vendorSearch}
                      onChange={(e) => setVendorSearch(e.target.value)}
                      placeholder="Tag pedagang (opsional, ketik nama toko)..."
                      aria-label="Tag pedagang"
                      className="min-h-9 w-full rounded-xl border border-line bg-base px-3 text-xs font-medium text-fg placeholder:text-muted focus:outline-none"
                    />
                    {filteredVendorTags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {filteredVendorTags.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setSelectedVendorId(v.id);
                              setVendorSearch("");
                            }}
                            className="inline-flex min-h-8 items-center gap-1 rounded-full border border-line bg-base px-2.5 text-[11px] font-bold text-fg transition-colors hover:bg-cyan hover:text-ink"
                          >
                            <span>#{v.businessName}</span>
                            <span className="text-[10px] text-muted">
                              ({v.isOpen ? "Buka" : "Tutup"})
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {imageUrl && (
              <div className="relative overflow-hidden rounded-2xl border border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="Preview lampiran"
                  className="max-h-64 w-full object-cover"
                />
                <button
                  type="button"
                  aria-label="Hapus gambar"
                  onClick={() => setImageUrl(null)}
                  className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full border border-line bg-card/90 text-fg"
                >
                  <X size={16} strokeWidth={2} />
                </button>
              </div>
            )}

            {(createThread.isError || uploadError) && (
              <p className="text-xs font-semibold text-danger">
                {uploadError ??
                  (createThread.error instanceof Error
                    ? createThread.error.message
                    : "Gagal mengirim postingan.")}
              </p>
            )}

            <div className="flex items-center justify-between border-t border-line pt-2.5">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="thread-image-upload"
                  className="inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-fg transition-colors hover:bg-base"
                  aria-label="Unggah gambar"
                >
                  <ImagePlus size={20} strokeWidth={2} aria-hidden="true" />
                </label>
                <input
                  id="thread-image-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadImage}
                  className="sr-only"
                />
                {uploadingImage && (
                  <span className="text-xs font-semibold text-muted">
                    Mengunggah foto...
                  </span>
                )}
                <span className="text-xs text-muted">{content.length}/500</span>
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.95 }}
                disabled={!content.trim() || createThread.isPending || uploadingImage}
                className="min-h-10 rounded-full border border-line bg-tangerine px-5 text-sm font-extrabold text-ink shadow-[var(--shadow-craft-sm)] disabled:opacity-50"
              >
                {createThread.isPending ? "Mengirim..." : "Posting"}
              </motion.button>
            </div>
          </div>
        </form>
      </CraftCard>

      <div className="min-h-0 flex-1 overflow-y-auto pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {pendingNewCount > 0 && (
        <button
          type="button"
          onClick={() => setVisibleCount(totalItems)}
          className="mb-3 w-full rounded-full border border-line bg-cyan py-2.5 text-center text-xs font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
        >
          Tampilkan {pendingNewCount} postingan baru
        </button>
      )}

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
      ) : displayedThreads.length === 0 ? (
        <CraftCard className="flex flex-col items-center gap-2 py-8 text-center">
          <MessagesSquare size={24} strokeWidth={2} className="text-muted" aria-hidden="true" />
          <p className="text-sm font-bold text-fg">Belum ada kabar di sekitar sini</p>
          <p className="text-xs text-muted">
            Jadilah yang pertama membagikan informasi jajanan dalam 72 jam terakhir.
          </p>
        </CraftCard>
      ) : (
        <div className="space-y-3">
          {displayedThreads.map((thread) => (
            <CraftCard key={thread.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-cyan text-xs font-extrabold text-ink">
                    {thread.authorName.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-extrabold text-fg">
                        {thread.vendor ? thread.vendor.businessName : thread.authorName}
                      </p>
                      {thread.vendor && (
                        <Link
                          href={`/umkm/${thread.vendor.id}`}
                          className="inline-flex items-center gap-1 rounded-full border border-line bg-lemon px-2 py-0.5 text-[11px] font-extrabold text-ink"
                        >
                          <Store size={12} strokeWidth={2} aria-hidden="true" />
                          {thread.vendor.avgRating !== null ? (
                            <span className="inline-flex items-center gap-0.5">
                              <Star
                                size={11}
                                strokeWidth={2}
                                className="fill-tangerine text-tangerine"
                                aria-hidden="true"
                              />
                              {thread.vendor.avgRating.toFixed(1)} ({thread.vendor.reviewCount})
                            </span>
                          ) : (
                            <span>Lihat Toko</span>
                          )}
                        </Link>
                      )}
                    </div>
                    <p className="text-xs text-muted">
                      Sekitar {thread.distanceM} m ·{" "}
                      {new Date(thread.createdAt).toLocaleString("id-ID")}
                    </p>
                  </div>
                </div>
                {thread.isOwner ? (
                  <button
                    type="button"
                    aria-label="Hapus postingan"
                    disabled={deleteThread.isPending}
                    onClick={() => deleteThread.mutate(thread.id)}
                    className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-base text-danger"
                  >
                    <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <p className="whitespace-pre-line text-sm text-fg">{thread.content}</p>

              {thread.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={thread.imageUrl}
                  alt="Foto postingan komunitas"
                  className="max-h-72 w-full rounded-2xl border border-line object-cover"
                />
              )}

              {thread.vendor ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-base p-2.5">
                  <Link
                    href={`/umkm/${thread.vendor.id}`}
                    className="text-xs font-extrabold text-fg underline-offset-2 hover:underline"
                  >
                    {thread.vendor.businessName}
                  </Link>
                  {thread.vendor.location ? (
                    <Link
                      href={`/?vendorId=${thread.vendor.id}`}
                      className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-line bg-cyan px-3 text-xs font-bold text-ink"
                    >
                      <Navigation size={14} strokeWidth={2} aria-hidden="true" />
                      Arahkan
                    </Link>
                  ) : (
                    <Badge tone="white">Lokasi nonaktif</Badge>
                  )}
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() =>
                    toggleLike.mutate({
                      threadId: thread.id,
                      liked: !thread.viewerLiked,
                    })
                  }
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line px-3.5 text-xs font-bold transition-colors ${
                    thread.viewerLiked ? "bg-pink text-ink" : "bg-base text-fg"
                  }`}
                >
                  <Heart
                    size={16}
                    strokeWidth={2}
                    className={thread.viewerLiked ? "fill-ink" : ""}
                    aria-hidden="true"
                  />
                  <span>{thread.likesCount} Suka</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => setSelectedThread(thread)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-line bg-base px-3.5 text-xs font-bold text-fg"
                >
                  <MessageCircle size={16} strokeWidth={2} aria-hidden="true" />
                  <span>{thread.repliesCount} Balasan</span>
                </motion.button>
              </div>
            </CraftCard>
          ))}

          {threadsQuery.data && threadsQuery.data.total > threadsQuery.data.pageSize ? (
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

      </div>

      <ReplySheet thread={selectedThread} onClose={() => setSelectedThread(null)} />
    </main>
  );
}
