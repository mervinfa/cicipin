"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, ShieldCheck, Star, X } from "lucide-react";
import { motion } from "motion/react";
import { Badge, CraftButton, CraftCard, Skeleton } from "@/shared/ui";
import {
  useCreateReview,
  useUpdateReview,
  useVendorReviews,
} from "../hooks/useReviews";

export function ReviewList({ vendorId }: { vendorId: string }) {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useVendorReviews(vendorId, page);

  return (
    <section aria-label="Ulasan terverifikasi" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-extrabold text-fg">Ulasan Pembeli</h2>
        {data && data.averageRating !== null ? (
          <Badge className="bg-lemon">
            {data.averageRating} / 5 ({data.total} ulasan)
          </Badge>
        ) : null}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : isError ? (
        <CraftCard className="space-y-2 text-center">
          <p className="text-xs font-semibold text-danger">
            {error instanceof Error ? error.message : "Gagal memuat ulasan."}
          </p>
          <CraftButton type="button" variant="secondary" onClick={() => void refetch()}>
            Coba lagi
          </CraftButton>
        </CraftCard>
      ) : !data || data.items.length === 0 ? (
        <CraftCard className="py-6 text-center">
          <p className="text-sm font-bold text-fg">Belum ada ulasan</p>
          <p className="mt-1 text-xs text-muted">
            Ulasan akan muncul dari pembeli yang telah menyelesaikan pre-order.
          </p>
        </CraftCard>
      ) : (
        <div className="space-y-2.5">
          {data.items.map((review) => (
            <CraftCard key={review.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-fg">
                    {review.authorName}
                  </span>
                  <Badge className="inline-flex items-center gap-1 bg-mint">
                    <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
                    Pembeli terverifikasi
                  </Badge>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-fg">
                  <Star size={14} strokeWidth={2} className="fill-tangerine text-tangerine" aria-hidden="true" />
                  {review.rating}/5
                </span>
              </div>
              <p className="text-sm text-fg">{review.content}</p>
              {review.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={review.imageUrl}
                  alt={`Foto ulasan ${review.authorName}`}
                  className="max-h-56 w-full rounded-xl border border-line object-cover"
                />
              )}
              <p className="text-[11px] text-muted">
                {new Date(review.createdAt).toLocaleString("id-ID")}
              </p>
            </CraftCard>
          ))}

          {data.total > data.pageSize ? (
            <div className="flex items-center justify-between pt-1">
              <CraftButton
                type="button"
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Sebelumnya
              </CraftButton>
              <span className="text-xs font-bold text-muted">Halaman {data.page}</span>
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
    </section>
  );
}

export function ReviewForm({
  preOrderId,
  vendorId,
  initialReview,
  onSuccess,
}: {
  preOrderId: string;
  vendorId?: string;
  initialReview?: {
    id: string;
    rating: number;
    content: string;
    imageUrl: string | null;
  } | null;
  onSuccess?: () => void;
}) {
  const isEditing = Boolean(initialReview);
  const [rating, setRating] = useState(initialReview?.rating ?? 5);
  const [content, setContent] = useState(initialReview?.content ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(
    initialReview?.imageUrl ?? null,
  );
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const createReview = useCreateReview(vendorId);
  const updateReview = useUpdateReview(vendorId);
  const activeMutation = isEditing ? updateReview : createReview;

  async function handleUploadImage(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", "REVIEW");
      const res = await fetch("/api/uploads", { method: "POST", body: formData });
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
      setUploading(false);
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!content.trim()) return;

    if (initialReview) {
      updateReview.mutate(
        {
          reviewId: initialReview.id,
          rating,
          content: content.trim(),
          imageUrl,
        },
        {
          onSuccess: () => {
            onSuccess?.();
          },
        },
      );
      return;
    }

    createReview.mutate(
      {
        preOrderId,
        rating,
        content: content.trim(),
        ...(imageUrl ? { imageUrl } : {}),
      },
      {
        onSuccess: () => {
          setContent("");
          setImageUrl(null);
          onSuccess?.();
        },
      },
    );
  };

  return (
    <CraftCard className="space-y-3">
      <h3 className="text-sm font-extrabold text-fg">
        {isEditing ? "Edit Ulasan Terverifikasi" : "Tulis Ulasan Terverifikasi"}
      </h3>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex items-center gap-2" role="group" aria-label="Pilih rating">
          {[1, 2, 3, 4, 5].map((value) => {
            const active = value <= rating;
            return (
              <motion.button
                key={value}
                type="button"
                whileHover={{ scale: 1.18 }}
                whileTap={{ scale: 0.85 }}
                animate={{ scale: active ? 1.08 : 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 24 }}
                onClick={() => setRating(value)}
                aria-label={`Beri rating ${value} bintang`}
                aria-pressed={value === rating}
                className="inline-flex size-11 items-center justify-center rounded-xl border border-line bg-base transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <Star
                  size={24}
                  strokeWidth={2}
                  className={
                    active
                      ? "fill-tangerine text-tangerine drop-shadow-xs"
                      : "fill-transparent text-muted"
                  }
                  aria-hidden="true"
                />
              </motion.button>
            );
          })}
          <span className="ml-1 text-xs font-bold text-muted">{rating}/5</span>
        </div>

        <textarea
          maxLength={300}
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Bagikan pengalamanmu..."
          className="w-full rounded-lg border-2 border-ink bg-white p-2.5 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        />

        {imageUrl && (
          <div className="relative overflow-hidden rounded-xl border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt="Preview foto ulasan"
              className="max-h-48 w-full object-cover"
            />
            <button
              type="button"
              aria-label="Hapus foto ulasan"
              onClick={() => setImageUrl(null)}
              className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full border border-line bg-card/90 text-fg"
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <label
            htmlFor={`review-img-${preOrderId}`}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-base px-3 text-xs font-bold text-fg transition-colors hover:bg-cyan hover:text-ink"
          >
            <ImagePlus size={16} strokeWidth={2} aria-hidden="true" />
            {uploading ? "Mengunggah..." : "Tambah Foto (Opsional)"}
          </label>
          <input
            id={`review-img-${preOrderId}`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleUploadImage}
            className="sr-only"
          />
        </div>

        {(activeMutation.isError || uploadError) ? (
          <p className="text-xs font-semibold text-danger">
            {uploadError ??
              (activeMutation.error instanceof Error
                ? activeMutation.error.message
                : "Gagal menyimpan ulasan.")}
          </p>
        ) : null}

        <CraftButton
          type="submit"
          isLoading={activeMutation.isPending}
          disabled={!content.trim() || uploading}
        >
          {isEditing ? "Simpan Perubahan Ulasan" : "Kirim Ulasan"}
        </CraftButton>
      </form>
    </CraftCard>
  );
}
