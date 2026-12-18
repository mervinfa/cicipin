"use client";

import Link from "next/link";
import { useState } from "react";
import { Flame, Map as MapIcon, MapPin, Navigation } from "lucide-react";
import { useDemandHeatmap } from "@/features/demand";
import { useUserLocation } from "@/features/live-map";
import { CraftButton, CraftCard, CraftInput, Skeleton } from "@/shared/ui";

const DEFAULT_CENTER = { lat: -6.9932, lng: 110.4203 };

export default function VendorDemandPage() {
  const { location, status: locationStatus, requestLocation } = useUserLocation();
  const center = location ?? DEFAULT_CENTER;
  const [q, setQ] = useState("");
  const [radiusM, setRadiusM] = useState(3000);

  const heatmapQuery = useDemandHeatmap(center.lat, center.lng, radiusM, q);
  const maxCount = Math.max(
    1,
    ...(heatmapQuery.data?.cells.map((c) => c.count) ?? [1]),
  );

  return (
    <main className="mx-auto max-w-2xl px-4 py-4 pb-24">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-fg">Permintaan Jajan</h1>
          <p className="text-xs text-muted">
            Area dengan minat beli tinggi berdasarkan sel grid 250 m
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/?demand=1"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-pink px-3 text-xs font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
          >
            <MapIcon size={16} strokeWidth={2} aria-hidden="true" />
            Lihat di Peta
          </Link>
          <CraftButton type="button" variant="accent" onClick={requestLocation}>
            <MapPin size={16} strokeWidth={2} className="mr-1.5" aria-hidden="true" />
            {locationStatus === "granted" ? "Lokasi Aktif" : "Gunakan Lokasi"}
          </CraftButton>
        </div>
      </div>

      <CraftCard className="mb-4 space-y-3">
        <div className="grid gap-3 md:grid-cols-2">
          <CraftInput
            label="Filter kata kunci jajanan"
            placeholder="Misal: batagor"
            maxLength={30}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <div className="space-y-1">
            <label htmlFor="demand-radius" className="block text-sm font-bold text-fg">
              Radius pantau
            </label>
            <select
              id="demand-radius"
              value={radiusM}
              onChange={(e) => setRadiusM(Number(e.target.value))}
              className="min-h-11 w-full rounded-xl border border-line bg-card px-3 text-sm font-semibold text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan"
            >
              <option value={1000}>1 km</option>
              <option value={3000}>3 km</option>
              <option value={5000}>5 km</option>
            </select>
          </div>
        </div>
      </CraftCard>

      {heatmapQuery.isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : heatmapQuery.isError ? (
        <CraftCard className="space-y-3 text-center">
          <p className="text-sm font-semibold text-danger">
            {heatmapQuery.error instanceof Error
              ? heatmapQuery.error.message
              : "Gagal memuat heatmap permintaan."}
          </p>
          <CraftButton
            type="button"
            variant="secondary"
            onClick={() => void heatmapQuery.refetch()}
          >
            Coba lagi
          </CraftButton>
        </CraftCard>
      ) : (
        <div className="space-y-4">
          {heatmapQuery.data && heatmapQuery.data.topQueries.length > 0 ? (
            <CraftCard variant="highlight" className="space-y-2">
              <div className="flex items-center gap-2">
                <Flame size={18} strokeWidth={2} aria-hidden="true" />
                <h2 className="text-sm font-extrabold text-ink dark:text-fg">
                  Top 5 Jajanan Dicari
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {heatmapQuery.data.topQueries.map((item) => (
                  <span
                    key={item.foodQuery}
                    className="inline-flex items-center rounded-full border border-line bg-base px-2.5 py-0.5 text-xs font-bold text-fg"
                  >
                    {item.foodQuery} ({item.count})
                  </span>
                ))}
              </div>
            </CraftCard>
          ) : null}

          {!heatmapQuery.data || heatmapQuery.data.cells.length === 0 ? (
            <CraftCard className="flex flex-col items-center gap-2 py-8 text-center">
              <Flame size={24} strokeWidth={2} className="text-muted" aria-hidden="true" />
              <p className="text-sm font-bold text-fg">Belum ada hotspot permintaan</p>
              <p className="text-xs text-muted">
                Sel area baru tampil bila terdapat minimal{" "}
                {heatmapQuery.data?.minUsers ?? 2} pengguna berbeda yang mencari jajanan.
              </p>
            </CraftCard>
          ) : (
            <div className="space-y-3">
              {heatmapQuery.data.cells.map((cell, index) => {
                const intensity = 0.25 + 0.55 * (cell.count / maxCount);
                return (
                  <CraftCard
                    key={`${cell.center.lat}-${cell.center.lng}`}
                    className="flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          style={{ opacity: intensity }}
                          className="inline-block h-4 w-4 rounded-full border-2 border-ink bg-pink"
                        />
                        <p className="text-sm font-extrabold text-fg">
                          Zona Permintaan #{index + 1}
                        </p>
                      </div>
                      <p className="text-xs text-muted">
                        {cell.count} request dari {cell.users} pembeli berbeda
                      </p>
                    </div>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${cell.center.lat},${cell.center.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border-2 border-ink bg-tangerine px-3 text-xs font-bold text-ink shadow-[var(--shadow-craft-sm)]"
                    >
                      <Navigation size={14} strokeWidth={2} aria-hidden="true" />
                      Arahkan ke Area
                    </a>
                  </CraftCard>
                );
              })}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
