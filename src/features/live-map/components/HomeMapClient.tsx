"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, LocateFixed, MapPin, Radar, RefreshCw, X } from "lucide-react";
import type { FoodCategory, VendorSummary } from "@/shared/contracts";
import type { LatLng } from "@/shared/lib/geo";
import { Badge, CraftButton, CraftCard, Logo, StockLabel } from "@/shared/ui";
import { MapView } from "./MapView";
import { useMapVendors } from "../hooks/useMapVendors";
import { useUserLocation } from "../hooks/useUserLocation";

const DEFAULT_CENTER: LatLng = { lat: -6.9932, lng: 110.4203 };

const CATEGORIES: { value: FoodCategory | "ALL"; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "JAJANAN_RINGAN", label: "Jajanan" },
  { value: "MAKANAN_BERAT", label: "Makanan Berat" },
  { value: "MINUMAN", label: "Minuman" },
  { value: "KUE_ROTI", label: "Kue & Roti" },
  { value: "LAINNYA", label: "Lainnya" },
];

export function HomeMapClient() {
  const { location, setLocation, status, requestLocation } = useUserLocation();
  const [category, setCategory] = useState<FoodCategory | undefined>(undefined);
  const [openOnly, setOpenOnly] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<VendorSummary | null>(null);

  const activeCenter = location ?? DEFAULT_CENTER;
  const { vendors, isLoading, isError, refetch } = useMapVendors({
    center: activeCenter,
    radiusM: 5000,
    category,
    openOnly,
  });

  return (
    <main className="relative flex h-[calc(100dvh-5rem)] flex-col bg-base md:h-[100dvh]">
      <header className="z-20 border-b-2 border-ink bg-white px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Logo />
            <Badge tone="lemon">{vendors.length} lapak</Badge>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-lg border-2 border-ink bg-white px-3 text-xs font-bold text-ink shadow-[var(--shadow-craft)] transition-transform duration-150 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[var(--shadow-craft-sm)]"
            >
              Masuk
            </Link>
            <CraftButton
              type="button"
              variant="accent"
              onClick={requestLocation}
              isLoading={status === "loading"}
              className="px-3 text-xs"
            >
              <LocateFixed size={16} strokeWidth={2} className="mr-1.5" aria-hidden="true" />
              Lokasi Saya
            </CraftButton>
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => {
            const active =
              (cat.value === "ALL" && !category) || cat.value === category;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() =>
                  setCategory(cat.value === "ALL" ? undefined : cat.value)
                }
                className={`min-h-11 shrink-0 rounded-full border-2 border-ink px-3.5 text-xs font-bold text-ink transition-colors duration-150 ${
                  active ? "bg-cyan" : "bg-white"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setOpenOnly((prev) => !prev)}
            className={`min-h-11 shrink-0 rounded-full border-2 border-ink px-3.5 text-xs font-bold text-ink transition-colors duration-150 ${
              openOnly ? "bg-mint" : "bg-white"
            }`}
          >
            Buka Saja
          </button>
        </div>

        {status === "denied" && (
          <p className="mt-2 rounded-lg border-2 border-ink bg-lemon px-3 py-2 text-xs font-semibold text-ink">
            Izin lokasi ditolak. Ketuk titik mana saja di peta untuk memilih lokasi secara manual.
          </p>
        )}

        {isError && (
          <div className="mt-2 flex items-center justify-between rounded-lg border-2 border-danger bg-white px-3 py-2 text-xs font-bold text-danger">
            <span>Gagal memuat lapak terdekat.</span>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex min-h-11 items-center gap-1 underline"
            >
              <RefreshCw size={16} strokeWidth={2} aria-hidden="true" />
              Coba Lagi
            </button>
          </div>
        )}
      </header>

      <div className="relative flex-1">
        <MapView
          center={activeCenter}
          vendors={vendors}
          selectedVendorId={selectedVendor?.id ?? null}
          onSelectVendor={(v) => setSelectedVendor(v)}
          onPickLocation={(coords) => setLocation(coords)}
        />

        {isLoading && vendors.length === 0 && (
          <div className="pointer-events-none absolute inset-x-4 top-4 rounded-xl border-2 border-ink bg-lemon px-4 py-3 text-center text-xs font-bold text-ink shadow-[var(--shadow-craft)]">
            Memuat lapak terdekat...
          </div>
        )}

        {!isLoading && !isError && vendors.length === 0 && (
          <div className="pointer-events-none absolute inset-x-4 top-4 rounded-xl border-2 border-ink bg-white px-4 py-3 text-center text-xs font-semibold text-muted shadow-[var(--shadow-craft)]">
            Belum ada lapak yang cocok di sekitar titik ini.
          </div>
        )}

        {selectedVendor && (
          <section
            aria-label={`Ringkasan ${selectedVendor.businessName}`}
            className="absolute inset-x-3 bottom-3 z-20 md:left-auto md:right-4 md:w-96"
          >
            <CraftCard className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-extrabold text-ink">
                      {selectedVendor.businessName}
                    </h2>
                    <StockLabel tone={selectedVendor.isOpen ? "BUKA" : "TUTUP"} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {selectedVendor.mobility === "MOBILE" ? (
                      <Badge tone="tangerine">
                        <Radar size={16} strokeWidth={2} className="mr-1" aria-hidden="true" />
                        Keliling
                      </Badge>
                    ) : (
                      <Badge tone="mint">Menetap</Badge>
                    )}
                    {selectedVendor.distanceM !== null && (
                      <Badge tone="white">
                        <MapPin size={16} strokeWidth={2} className="mr-1" aria-hidden="true" />
                        {selectedVendor.distanceM} m
                      </Badge>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Tutup detail"
                  onClick={() => setSelectedVendor(null)}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border-2 border-ink bg-white text-ink"
                >
                  <X size={20} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              <Link
                href={`/umkm/${selectedVendor.id}`}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-lg border-2 border-ink bg-tangerine px-4 text-sm font-extrabold text-ink shadow-[var(--shadow-craft)] transition-transform duration-150 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[var(--shadow-craft-sm)]"
              >
                Lihat Menu & Detail
                <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
              </Link>
            </CraftCard>
          </section>
        )}
      </div>
    </main>
  );
}
