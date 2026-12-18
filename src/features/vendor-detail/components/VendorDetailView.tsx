"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Clock, MapPin, MessageCircle, Star } from "lucide-react";
import { ChatSheet } from "@/features/chat/components/ChatSheet";
import { FavoriteButton } from "@/features/favorites";
import { PreOrderSection } from "@/features/preorder";
import { ReviewList } from "@/features/reviews";
import { CraftCard, StockLabel } from "@/shared/ui";
import type { FoodCategory, MobilityType, StockStatus } from "@/shared/contracts";

export type VendorDetailDto = {
  id: string;
  businessName: string;
  description: string | null;
  category: FoodCategory;
  mobility: MobilityType;
  isOpen: boolean;
  photoUrl: string | null;
  addressText: string | null;
  location: { lat: number; lng: number } | null;
  distanceM: number | null;
  shareExpiresAt: string | null;
  averageRating: number | null;
  reviewCount: number;
  menuItems: {
    id: string;
    name: string;
    description: string | null;
    price: number;
    imageUrl: string | null;
    tags: string[];
    stockStatus: StockStatus;
  }[];
  schedules: {
    dayOfWeek: number;
    openTime: string;
    closeTime: string;
  }[];
};

const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function VendorDetailView({ detail }: { detail: VendorDetailDto }) {
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-5 pb-24">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/cari"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-bold text-fg hover:underline"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          Kembali ke Pencarian
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-cyan px-3.5 text-xs font-extrabold text-ink shadow-[var(--shadow-craft-sm)] transition-transform active:scale-95"
          >
            <MessageCircle size={15} strokeWidth={2} aria-hidden="true" />
            Chat
          </button>
          <FavoriteButton vendorId={detail.id} />
        </div>
      </div>

      <ChatSheet
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        vendorId={detail.id}
        vendorName={detail.businessName}
      />

      <CraftCard variant="highlight" className="flex flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {detail.photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={detail.photoUrl}
                alt={detail.businessName}
                className="size-16 shrink-0 rounded-xl border border-line object-cover"
              />
            )}
            <div>
              <h1 className="text-xl font-bold text-ink dark:text-fg">{detail.businessName}</h1>
              <p className="text-xs font-medium text-ink/70 dark:text-muted">
                {detail.mobility === "MOBILE" ? "Pedagang Keliling" : "Warung Menetap"}
              </p>
            </div>
          </div>
          <StockLabel tone={detail.isOpen ? "BUKA" : "TUTUP"} />
        </div>

        {detail.description && <p className="text-sm text-ink dark:text-fg">{detail.description}</p>}

        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-ink dark:text-fg">
          {detail.averageRating !== null && (
            <span className="inline-flex items-center gap-1">
              <Star className="h-4 w-4 fill-tangerine text-tangerine" strokeWidth={2} />
              {detail.averageRating} ({detail.reviewCount} ulasan)
            </span>
          )}
          {detail.addressText && (
            <span className="inline-flex items-center gap-1 text-ink/70 dark:text-muted">
              <MapPin className="h-4 w-4" strokeWidth={2} />
              {detail.addressText}
            </span>
          )}
        </div>
      </CraftCard>

      {detail.schedules.length > 0 && (
        <CraftCard className="flex flex-col gap-2 p-4">
          <div className="flex items-center gap-1.5 text-sm font-bold text-fg">
            <Clock className="h-4 w-4" strokeWidth={2} />
            Jadwal Operasional
          </div>
          <div className="grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
            {detail.schedules.map((s) => (
              <div key={s.dayOfWeek} className="flex justify-between border-b border-line py-1">
                <span className="font-semibold text-fg">
                  {DAY_NAMES[s.dayOfWeek] ?? `Hari ${s.dayOfWeek}`}
                </span>
                <span className="text-muted">
                  {s.openTime} - {s.closeTime}
                </span>
              </div>
            ))}
          </div>
        </CraftCard>
      )}

      <div className="flex flex-col gap-2">
        <h2 className="text-base font-bold text-fg">
          Daftar Menu ({detail.menuItems.length})
        </h2>
        {detail.menuItems.length === 0 ? (
          <CraftCard className="p-5 text-center text-sm text-muted">
            UMKM ini belum menambahkan daftar menu.
          </CraftCard>
        ) : (
          <div className="flex flex-col gap-2.5">
            {detail.menuItems.map((item) => (
              <CraftCard key={item.id} className="flex items-start justify-between gap-3 p-4">
                <div className="flex items-start gap-3">
                  {item.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="size-16 shrink-0 rounded-xl border border-line object-cover"
                    />
                  )}
                  <div className="flex flex-col gap-1">
                    <h3 className="text-sm font-bold text-fg">{item.name}</h3>
                    <p className="text-sm font-bold text-fg">{formatRupiah(item.price)}</p>
                    {item.description && (
                      <p className="text-xs text-muted">{item.description}</p>
                    )}
                  </div>
                </div>
                <StockLabel tone={item.stockStatus} />
              </CraftCard>
            ))}
          </div>
        )}
      </div>

      <PreOrderSection
        vendorId={detail.id}
        isOpen={detail.isOpen}
        mobility={detail.mobility}
        menuItems={detail.menuItems}
      />

      <ReviewList vendorId={detail.id} />
    </div>
  );
}
