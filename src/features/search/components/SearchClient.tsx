"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MapPin, RefreshCw, Search, Star } from "lucide-react";
import {
  CraftButton,
  CraftCard,
  CraftInput,
  Skeleton,
  StockLabel,
} from "@/shared/ui";
import { ProfileButton } from "@/shared/shell";
import type { FoodCategory, MobilityType, StockStatus, VendorSummary } from "@/shared/contracts";

type SearchResultItem = {
  vendor: VendorSummary;
  matchedItems: {
    id: string;
    name: string;
    price: number;
    stockStatus: StockStatus;
  }[];
  score: number;
};

type SearchResponse = {
  items: SearchResultItem[];
  page: number;
  pageSize: number;
  total: number;
};

type PopularVendorDto = {
  id: string;
  businessName: string;
  category: FoodCategory;
  mobility: MobilityType;
  isOpen: boolean;
  photoUrl: string | null;
  userOrderCount: number;
  totalOrderCount: number;
  averageRating: number | null;
};

const DEFAULT_COORDS = { lat: -6.9903, lng: 110.4229 };

const CATEGORY_OPTIONS: { value: "" | FoodCategory; label: string }[] = [
  { value: "", label: "Semua Kategori" },
  { value: "JAJANAN_RINGAN", label: "Jajanan Ringan" },
  { value: "MAKANAN_BERAT", label: "Makanan Berat" },
  { value: "MINUMAN", label: "Minuman" },
  { value: "KUE_ROTI", label: "Kue & Roti" },
  { value: "LAINNYA", label: "Lainnya" },
];

const MOBILITY_OPTIONS: { value: "" | MobilityType; label: string }[] = [
  { value: "", label: "Semua" },
  { value: "MOBILE", label: "Keliling" },
  { value: "STATIONARY", label: "Menetap" },
];

function formatRupiah(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function SearchClient() {
  const [inputQuery, setInputQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [category, setCategory] = useState<"" | FoodCategory>("");
  const [mobility, setMobility] = useState<"" | MobilityType>("");
  const [coords, setCoords] = useState(DEFAULT_COORDS);
  const [locStatus, setLocStatus] = useState<"default" | "gps" | "denied">("default");

  const popularQuery = useQuery({
    queryKey: ["search-popular-vendors"],
    queryFn: async () => {
      const res = await fetch("/api/search/popular");
      if (!res.ok) return [] as PopularVendorDto[];
      const json = (await res.json()) as {
        data?: { vendors: PopularVendorDto[] };
      };
      return json.data?.vendors ?? [];
    },
  });

  const popularVendors = popularQuery.data ?? [];

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["search-vendors", submittedQuery, coords.lat, coords.lng, category, mobility],
    enabled: submittedQuery.trim().length >= 2,
    queryFn: async (): Promise<SearchResponse> => {
      const params = new URLSearchParams({
        q: submittedQuery.trim(),
        lat: String(coords.lat),
        lng: String(coords.lng),
        radiusM: "5000",
      });
      if (category) params.set("category", category);
      if (mobility) params.set("mobility", mobility);

      const res = await fetch(`/api/search?${params.toString()}`);
      const json = (await res.json()) as { data?: SearchResponse; error?: { message?: string } };
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message ?? "Gagal mencari jajanan.");
      }
      return json.data;
    },
  });

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (inputQuery.trim().length < 2) return;
    setSubmittedQuery(inputQuery.trim());
  };

  const requestGps = () => {
    if (!("geolocation" in navigator)) {
      setLocStatus("denied");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocStatus("gps");
      },
      () => {
        setLocStatus("denied");
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-5 pb-24">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-fg">Cari Jajanan</h1>
          <p className="text-sm text-muted">
            Temukan UMKM terdekat berdasarkan menu, nama usaha, atau tag.
          </p>
        </div>
        <ProfileButton />
      </div>

      <CraftCard className="p-4">
        <form onSubmit={handleSearch} className="flex flex-col gap-3">
          <div className="flex gap-2">
            <div className="flex-1">
              <CraftInput
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Cari cilok, bakso, es teh..."
                aria-label="Kata kunci pencarian"
              />
            </div>
            <CraftButton
              type="submit"
              variant="primary"
              disabled={inputQuery.trim().length < 2}
              aria-label="Cari"
            >
              <Search className="h-4 w-4" strokeWidth={2} />
              Cari
            </CraftButton>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={requestGps}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border-2 border-ink bg-cyan px-3 py-1.5 text-xs font-bold text-ink shadow-craft-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <MapPin className="h-4 w-4" strokeWidth={2} />
              {locStatus === "gps" ? "Lokasi GPS Aktif" : "Gunakan Lokasi Saya"}
            </button>
            {locStatus === "denied" && (
              <span className="text-xs text-muted">
                Izin lokasi ditolak, memakai titik pusat kota.
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_OPTIONS.map((opt) => (
              <button
                key={opt.value || "ALL"}
                type="button"
                onClick={() => setCategory(opt.value)}
                className={`min-h-[44px] rounded-lg border-2 border-ink px-2.5 py-1 text-xs font-bold ${
                  category === opt.value ? "bg-lemon text-ink shadow-craft-sm" : "bg-white text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {MOBILITY_OPTIONS.map((opt) => (
              <button
                key={opt.value || "ALL_MOB"}
                type="button"
                onClick={() => setMobility(opt.value)}
                className={`min-h-11 rounded-full border border-line px-3 py-1.5 text-xs font-bold transition-colors ${
                  mobility === opt.value ? "bg-tangerine text-ink" : "bg-card text-fg"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {popularVendors.length > 0 && (
            <div className="space-y-2 border-t border-line pt-2.5">
              <span className="block text-xs font-bold text-muted">
                Rekomendasi Pedagang Untukmu (FYP)
              </span>
              <div className="grid gap-2 sm:grid-cols-2">
                {popularVendors.map((v) => (
                  <Link
                    key={v.id}
                    href={`/umkm/${v.id}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-line bg-base p-2.5 transition-colors hover:bg-lemon/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-fg">
                        {v.businessName}
                      </p>
                      <p className="mt-0.5 text-[11px] font-semibold text-muted">
                        {v.mobility === "MOBILE" ? "Keliling" : "Menetap"}
                        {v.userOrderCount > 0
                          ? ` · Sering kamu beli (${v.userOrderCount}x)`
                          : v.totalOrderCount > 0
                            ? ` · Populer (${v.totalOrderCount} pesanan)`
                            : ""}
                        {v.averageRating !== null ? ` · ${v.averageRating}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {v.averageRating !== null && (
                        <Star
                          size={14}
                          strokeWidth={2}
                          className="fill-tangerine text-tangerine"
                          aria-hidden="true"
                        />
                      )}
                      <StockLabel tone={v.isOpen ? "BUKA" : "TUTUP"} />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </form>
      </CraftCard>

      {isLoading && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      )}

      {isError && (
        <CraftCard className="flex flex-col items-start gap-3 p-4">
          <p className="text-sm font-semibold text-danger">
            {error instanceof Error ? error.message : "Gagal melakukan pencarian."}
          </p>
          <CraftButton type="button" variant="secondary" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" strokeWidth={2} />
            Coba Lagi
          </CraftButton>
        </CraftCard>
      )}

      {!isLoading && !isError && submittedQuery.length >= 2 && data && data.items.length === 0 && (
        <CraftCard className="p-6 text-center">
          <p className="text-base font-bold text-fg">Tidak ada hasil</p>
          <p className="mt-1 text-sm text-muted">
            Coba kata kunci lain atau ubah filter kategori.
          </p>
        </CraftCard>
      )}

      {!isLoading && !isError && data && data.items.length > 0 && (
        <div className="flex flex-col gap-3">
          {data.items.map(({ vendor, matchedItems }) => (
            <Link key={vendor.id} href={`/umkm/${vendor.id}`} className="block">
              <CraftCard className="flex flex-col gap-2.5 p-4 transition-transform active:translate-x-[1px] active:translate-y-[1px]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-fg">{vendor.businessName}</h2>
                    <p className="text-xs text-muted">
                      {vendor.mobility === "MOBILE" ? "Pedagang Keliling" : "Warung Menetap"}
                      {vendor.distanceM !== null ? ` - ${vendor.distanceM} m` : ""}
                    </p>
                  </div>
<StockLabel tone={vendor.isOpen ? "BUKA" : "TUTUP"} />
                </div>

                {matchedItems.length > 0 && (
                  <div className="flex flex-col gap-1.5 border-t border-line pt-2">
                    {matchedItems.slice(0, 3).map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-fg">
                          {item.name} ({formatRupiah(item.price)})
                        </span>
                        <StockLabel tone={item.stockStatus} />
                      </div>
                    ))}
                  </div>
                )}
              </CraftCard>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
