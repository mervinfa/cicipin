"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, MapPin, Search } from "lucide-react";
import { FavoriteButton, useFavorites } from "@/features/favorites";
import { Badge, CraftButton, CraftCard, Skeleton } from "@/shared/ui";
import { ProfileButton } from "@/shared/shell";

export default function FavoritesPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useFavorites(page);

  return (
    <main className="mx-auto max-w-2xl px-4 py-4 pb-24">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold text-fg">UMKM Favorit</h1>
        <div className="flex items-center gap-2">
          <Badge className="bg-pink">Ikuti Lapak</Badge>
          <ProfileButton />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : isError ? (
        <CraftCard className="space-y-3 text-center">
          <p className="text-sm font-semibold text-danger">
            {error instanceof Error ? error.message : "Gagal memuat favorit."}
          </p>
          <CraftButton type="button" variant="secondary" onClick={() => void refetch()}>
            Coba lagi
          </CraftButton>
        </CraftCard>
      ) : !data || data.items.length === 0 ? (
        <CraftCard className="flex flex-col items-center gap-2 py-8 text-center">
          <Heart size={24} strokeWidth={2} className="text-muted" aria-hidden="true" />
          <p className="text-sm font-bold text-fg">Belum ada UMKM favorit</p>
          <p className="text-xs text-muted">
            Simpan pedagang favorit agar mendapat notifikasi saat mereka buka atau menyalakan Live Radar.
          </p>
          <Link
            href="/cari"
            className="mt-2 inline-flex min-h-11 items-center rounded-lg border-2 border-ink bg-tangerine px-4 text-sm font-bold text-ink shadow-[var(--shadow-craft)]"
          >
            Cari Jajanan
          </Link>
        </CraftCard>
      ) : (
        <div className="space-y-3">
          {data.items.map((vendor) => (
            <CraftCard key={vendor.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/umkm/${vendor.id}`}
                    className="truncate text-base font-extrabold text-fg underline-offset-2 hover:underline"
                  >
                    {vendor.businessName}
                  </Link>
                  <Badge
                    className={
                      vendor.isOpen
                        ? "bg-mint text-ink"
                        : "border-danger bg-white text-danger"
                    }
                  >
                    {vendor.isOpen ? "Buka" : "Tutup"}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span>{vendor.mobility === "MOBILE" ? "Pedagang Keliling" : "Mangkal"}</span>
                  {vendor.location ? (
                    <span className="inline-flex items-center gap-1 text-fg">
                      <MapPin size={14} strokeWidth={2} aria-hidden="true" />
                      Lokasi tersedia
                    </span>
                  ) : null}
                </div>
              </div>
              <FavoriteButton vendorId={vendor.id} initialFavorited />
            </CraftCard>
          ))}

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
          <div className="pt-2">
            <Link
              href="/cari"
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-tangerine px-4 text-sm font-extrabold text-ink shadow-[var(--shadow-craft-sm)] transition-transform active:translate-y-0.5"
            >
              <Search size={16} strokeWidth={2} aria-hidden="true" />
              Cari Jajanan untuk Ditambahkan
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
