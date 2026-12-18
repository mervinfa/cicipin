"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Flame,
  LocateFixed,
  MapPin,
  Navigation,
  Radar,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMe } from "@/features/auth";
import { RequestJajanCard } from "@/features/demand";
import { FavoriteButton } from "@/features/favorites";
import type { FoodCategory, VendorSummary } from "@/shared/contracts";
import type { LatLng } from "@/shared/lib/geo";
import { ProfileButton } from "@/shared/shell";
import { Badge, BottomSheet, CraftCard, Logo, StockLabel, ThemeToggle } from "@/shared/ui";
import { MapView } from "./MapView";
import { useMapVendors } from "../hooks/useMapVendors";
import { useRouteToVendor } from "../hooks/useRouteToVendor";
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

function formatDistance(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${meters} m`;
}

export function HomeMapClient() {
  const { data: me } = useMe();
  const { location, setLocation, status, requestLocation } = useUserLocation(true);
  const [category, setCategory] = useState<FoodCategory | undefined>(undefined);
  const [openOnly, setOpenOnly] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<VendorSummary | null>(null);
  const [mapSheet, setMapSheet] = useState<"demand" | null>(null);
  const [pickingDemandPoint, setPickingDemandPoint] = useState(false);
  const [demandCoords, setDemandCoords] = useState<LatLng | null>(null);
  const [targetVendorId, setTargetVendorId] = useState<string | null>(null);
  const [showRoute, setShowRoute] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [radarAlert, setRadarAlert] = useState<string | null>(null);

  const activeCenter = location ?? DEFAULT_CENTER;
  const { vendors, isLoading, isError, refetch } = useMapVendors({
    center: activeCenter,
    radiusM: 10000,
    category,
    openOnly,
  });

  useEffect(() => {
    const onRadarFocus = () => {
      setSelectedVendor(null);
      setShowRoute(false);
      setRadarAlert(null);
      requestLocation();
      if (
        me?.role === "VENDOR" &&
        me.vendor?.mobility === "MOBILE" &&
        typeof navigator !== "undefined" &&
        navigator.geolocation
      ) {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            try {
              const res = await fetch("/api/vendors/me/share/location", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  lat: pos.coords.latitude,
                  lng: pos.coords.longitude,
                  accuracyM: pos.coords.accuracy,
                }),
              });
              if (!res.ok) {
                setRadarAlert(
                  "Toko sedang tutup. Buka Live Radar di Dashboard terlebih dahulu.",
                );
              } else {
                void refetch();
              }
            } catch {
              setRadarAlert("Gagal memperbarui lokasi Live Radar.");
            }
          },
          () => undefined,
          { enableHighAccuracy: false, maximumAge: 60_000, timeout: 10_000 },
        );
      } else {
        void refetch();
      }
    };
    const onOpenSheet = (event: Event) => {
      const detail = (event as CustomEvent<"demand">).detail;
      if (detail === "demand") {
        setMapSheet("demand");
      }
    };

    const params = new URLSearchParams(window.location.search);
    const sheetParam = params.get("sheet");
    if (sheetParam === "demand") {
      setMapSheet("demand");
    }
    const vendorParam = params.get("vendorId");
    if (vendorParam) {
      setTargetVendorId(vendorParam);
    }

    window.addEventListener("cicipin:radar-focus", onRadarFocus);
    window.addEventListener("cicipin:open-map-sheet", onOpenSheet);
    return () => {
      window.removeEventListener("cicipin:radar-focus", onRadarFocus);
      window.removeEventListener("cicipin:open-map-sheet", onOpenSheet);
    };
  }, [requestLocation, refetch, me]);

  useEffect(() => {
    if (!targetVendorId || vendors.length === 0) return;
    const found = vendors.find((v) => v.id === targetVendorId);
    if (found) {
      setSelectedVendor(found);
      setShowRoute(true);
      setTargetVendorId(null);
    }
  }, [targetVendorId, vendors]);

  const routeQuery = useRouteToVendor(
    activeCenter,
    selectedVendor?.location ?? null,
    showRoute,
  );

  const selectVendor = useCallback((v: VendorSummary | null) => {
    setSelectedVendor(v);
    setShowRoute(false);
  }, []);

  const handlePickLocation = useCallback(
    (coords: LatLng) => {
      if (pickingDemandPoint) {
        setDemandCoords(coords);
        setPickingDemandPoint(false);
        setMapSheet("demand");
        return;
      }
      if (status !== "granted") {
        setLocation(coords);
      }
    },
    [pickingDemandPoint, status, setLocation],
  );

  const googleMapsUrl =
    selectedVendor?.location
      ? `https://www.google.com/maps/dir/?api=1&origin=${activeCenter.lat},${activeCenter.lng}&destination=${selectedVendor.location.lat},${selectedVendor.location.lng}`
      : null;

  const filterBar = (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible">
      {CATEGORIES.map((cat) => {
        const active =
          (cat.value === "ALL" && !category) || cat.value === category;
        return (
          <motion.button
            key={cat.value}
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() =>
              setCategory(cat.value === "ALL" ? undefined : cat.value)
            }
            className={`min-h-11 shrink-0 rounded-full border border-line px-3.5 text-xs font-bold transition-colors duration-150 ${
              active ? "bg-cyan text-ink" : "bg-card text-fg hover:bg-base"
            }`}
          >
            {cat.label}
          </motion.button>
        );
      })}
      <motion.button
        type="button"
        whileTap={{ scale: 0.96 }}
        onClick={() => setOpenOnly((prev) => !prev)}
        className={`min-h-11 shrink-0 rounded-full border border-line px-3.5 text-xs font-bold transition-colors duration-150 ${
          openOnly ? "bg-mint text-ink" : "bg-card text-fg hover:bg-base"
        }`}
      >
        Buka Saja
      </motion.button>
    </div>
  );

  return (
    <main className="fixed inset-x-0 top-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] flex flex-col bg-base md:relative md:inset-auto md:h-[100dvh]">
      {/* Header Mobile: logo cicipin di kiri, notifikasi, toggle tema & avatar profil bulat di pojok kanan */}
      <header className="z-20 border-b border-line bg-nav px-4 py-3 md:hidden">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" aria-label="Kembali ke Peta">
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/notifikasi"
              aria-label="Notifikasi"
              className="inline-flex size-11 items-center justify-center rounded-full border border-line bg-card text-fg shadow-[var(--shadow-craft-sm)] transition-transform active:scale-95"
            >
              <Bell size={18} strokeWidth={2} aria-hidden="true" />
            </Link>
            <ThemeToggle />
            <ProfileButton />
          </div>
        </div>

        <div className="mt-2.5">{filterBar}</div>

        {(status === "denied" || status === "error") && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-line bg-lemon px-3 py-2 text-xs font-semibold text-ink">
            <span>
              {status === "denied"
                ? "Izin lokasi ditolak. Ketuk peta untuk memilih titikmu."
                : "Lokasi belum terdeteksi. Ketuk peta untuk pilih titik atau coba lagi."}
            </span>
            <button
              type="button"
              onClick={requestLocation}
              className="shrink-0 rounded-lg border border-line bg-white px-2.5 py-1 text-[11px] font-extrabold text-ink"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {isError && (
          <div className="mt-2 flex items-center justify-between rounded-xl border border-danger/60 bg-card px-3 py-2 text-xs font-bold text-danger">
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

      {/* Panel Mengambang Mode Web/Desktop ala Google Maps */}
      <aside
        aria-label="Panel kontrol peta"
        className="pointer-events-none hidden md:absolute md:left-4 md:top-4 md:z-20 md:flex md:max-h-[calc(100dvh-2rem)] md:w-96 md:flex-col md:gap-2.5"
      >
        <div className="pointer-events-auto space-y-2.5 rounded-2xl border border-line bg-card/95 p-3.5 shadow-[var(--shadow-craft)] backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <Link
              href="/cari"
              className="flex min-h-11 flex-1 items-center gap-2 rounded-full border border-line bg-base px-3.5 text-xs font-semibold text-muted transition-colors hover:bg-card hover:text-fg"
            >
              <Search size={16} strokeWidth={2} aria-hidden="true" />
              <span className="truncate">Cari jajanan atau lapak...</span>
            </Link>
            <button
              type="button"
              onClick={() => setPanelOpen((prev) => !prev)}
              aria-label={panelOpen ? "Sembunyikan daftar lapak" : "Tampilkan daftar lapak"}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-base text-fg transition-colors hover:bg-cyan hover:text-ink"
            >
              {panelOpen ? (
                <ChevronUp size={18} strokeWidth={2} aria-hidden="true" />
              ) : (
                <ChevronDown size={18} strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </div>

          {(status === "denied" || status === "error") && (
            <button
              type="button"
              onClick={requestLocation}
              className="w-full rounded-lg border border-line bg-lemon px-2.5 py-1.5 text-left text-[11px] font-bold text-ink"
            >
              Lokasi belum aktif. Ketuk peta atau klik untuk deteksi ulang.
            </button>
          )}

          {filterBar}
        </div>

        {panelOpen && (
          <div className="pointer-events-auto flex-1 space-y-2.5 overflow-y-auto rounded-2xl border border-line bg-card/95 p-3 shadow-[var(--shadow-craft)] backdrop-blur-sm">
            {isError && (
              <div className="flex items-center justify-between rounded-xl border border-danger/60 bg-card px-3 py-2 text-xs font-bold text-danger">
                <span>Gagal memuat lapak.</span>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="inline-flex min-h-11 items-center gap-1 underline"
                >
                  Coba Lagi
                </button>
              </div>
            )}

            {radarAlert && (
          <div
            role="alert"
            className="absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2 rounded-2xl border border-line bg-lemon px-3.5 py-2.5 text-xs font-bold text-ink shadow-[var(--shadow-craft)] md:left-auto md:right-16 md:max-w-md"
          >
            <span>{radarAlert}</span>
            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                href="/vendor/dashboard"
                className="rounded-lg border border-line bg-tangerine px-2.5 py-1 text-[11px] font-extrabold text-ink"
              >
                Buka Dashboard
              </Link>
              <button
                type="button"
                aria-label="Tutup peringatan"
                onClick={() => setRadarAlert(null)}
                className="inline-flex size-7 items-center justify-center rounded-full border border-line bg-white text-ink"
              >
                <X size={14} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {isLoading && vendors.length === 0 && (
              <p className="rounded-2xl border border-line bg-lemon p-3 text-xs font-bold text-ink">
                Memuat lapak terdekat...
              </p>
            )}

            {!isLoading && !isError && vendors.length === 0 && (
              <p className="rounded-2xl border border-dashed border-line p-4 text-center text-xs font-semibold text-muted">
                Belum ada lapak di sekitar titik ini.
              </p>
            )}

            {vendors.map((v, idx) => {
              const selected = selectedVendor?.id === v.id;
              return (
                <motion.button
                  key={v.id}
                  type="button"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.15, delay: Math.min(idx, 8) * 0.03 }}
                  onClick={() => selectVendor(v)}
                  className={`w-full rounded-2xl border border-line p-3.5 text-left transition-colors ${
                    selected
                      ? "bg-lemon text-ink shadow-[var(--shadow-craft)]"
                      : "bg-card text-fg hover:bg-base"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-extrabold">
                      {v.businessName}
                    </span>
                    <StockLabel tone={v.isOpen ? "BUKA" : "TUTUP"} />
                  </div>
                  <div
                    className={`mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold ${
                      selected ? "text-ink/80" : "text-muted"
                    }`}
                  >
                    <span>{v.mobility === "MOBILE" ? "Keliling" : "Menetap"}</span>
                    {v.distanceM !== null && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={14} strokeWidth={2} aria-hidden="true" />
                        {formatDistance(v.distanceM)}
                      </span>
                    )}
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}

        <AnimatePresence>
          {selectedVendor && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto space-y-2.5 rounded-2xl border border-line bg-lemon p-4 text-ink shadow-[var(--shadow-craft)]"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="truncate text-sm font-extrabold text-ink">
                  {selectedVendor.businessName}
                </h2>
                <button
                  type="button"
                  aria-label="Tutup pilihan"
                  onClick={() => selectVendor(null)}
                  className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-white text-ink"
                >
                  <X size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </div>

              {showRoute && routeQuery.data && (
                <p className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-bold text-ink">
                  Estimasi rute: {formatDistance(routeQuery.data.distanceM)} (sekitar{" "}
                  {routeQuery.data.durationMin} menit)
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setShowRoute((prev) => !prev)}
                  className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line px-3 text-xs font-extrabold text-ink shadow-[var(--shadow-craft-sm)] ${
                    showRoute ? "bg-cyan" : "bg-white"
                  }`}
                >
                  <Navigation size={15} strokeWidth={2} aria-hidden="true" />
                  {routeQuery.isFetching
                    ? "Memuat..."
                    : showRoute
                      ? "Tutup Rute"
                      : "Rute di Peta"}
                </button>
                {googleMapsUrl && (
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 text-xs font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
                  >
                    <ExternalLink size={15} strokeWidth={2} aria-hidden="true" />
                    Google Maps
                  </a>
                )}
              </div>

              <Link
                href={`/umkm/${selectedVendor.id}`}
                className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-xl border border-line bg-tangerine px-4 text-sm font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
              >
                Lihat Menu &amp; Detail
                <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </aside>

      {/* Area Peta Utama */}
      <div className="relative flex-1">
        <MapView
          center={activeCenter}
          vendors={vendors}
          selectedVendorId={selectedVendor?.id ?? null}
          routePositions={showRoute ? routeQuery.data?.positions : undefined}
          routeIsFallback={routeQuery.data?.isFallback ?? false}
          onSelectVendor={selectVendor}
          onPickLocation={handlePickLocation}
        />

        <div className="absolute left-3 top-3 z-20 flex flex-wrap gap-2 md:left-auto md:right-16">
          {me?.role === "VENDOR" ? (
            <Link
              href="/vendor/permintaan"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-pink px-3.5 text-xs font-extrabold text-ink shadow-[var(--shadow-craft-sm)] transition-transform active:scale-95"
            >
              <Flame size={15} strokeWidth={2} aria-hidden="true" />
              Heatmap Permintaan
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setMapSheet("demand")}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-pink px-3.5 text-xs font-extrabold text-ink shadow-[var(--shadow-craft-sm)] transition-transform active:scale-95"
            >
              <Flame size={15} strokeWidth={2} aria-hidden="true" />
              Request Jajan
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={requestLocation}
          aria-label="Deteksi ulang lokasi saya"
          title="Deteksi ulang lokasi saya"
          className="absolute right-3 top-3 z-20 inline-flex size-11 items-center justify-center rounded-full border border-line bg-card text-fg shadow-[var(--shadow-craft-sm)] transition-transform active:scale-95"
        >
          <LocateFixed
            size={18}
            strokeWidth={2}
            className={status === "loading" ? "animate-pulse text-tangerine" : ""}
            aria-hidden="true"
          />
        </button>

        {radarAlert && (
          <div
            role="alert"
            className="absolute inset-x-3 top-3 z-20 flex items-center justify-between gap-2 rounded-2xl border border-line bg-lemon px-3.5 py-2.5 text-xs font-bold text-ink shadow-[var(--shadow-craft)] md:left-auto md:right-16 md:max-w-md"
          >
            <span>{radarAlert}</span>
            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                href="/vendor/dashboard"
                className="rounded-lg border border-line bg-tangerine px-2.5 py-1 text-[11px] font-extrabold text-ink"
              >
                Buka Dashboard
              </Link>
              <button
                type="button"
                aria-label="Tutup peringatan"
                onClick={() => setRadarAlert(null)}
                className="inline-flex size-7 items-center justify-center rounded-full border border-line bg-white text-ink"
              >
                <X size={14} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {isLoading && vendors.length === 0 && (
          <div className="pointer-events-none absolute inset-x-4 top-4 rounded-2xl border border-line bg-lemon px-4 py-3 text-center text-xs font-bold text-ink shadow-[var(--shadow-craft)] md:hidden">
            Memuat lapak terdekat...
          </div>
        )}

        {!isLoading && !isError && vendors.length === 0 && (
          <div className="pointer-events-none absolute inset-x-4 top-4 rounded-2xl border border-line bg-card px-4 py-3 text-center text-xs font-semibold text-muted shadow-[var(--shadow-craft)] md:hidden">
            Belum ada lapak yang cocok di sekitar titik ini.
          </div>
        )}

        {/* Bottom Sheet Detail Singkat di Mobile */}
        <AnimatePresence>
          {selectedVendor && (
            <motion.section
              aria-label={`Ringkasan ${selectedVendor.businessName}`}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-3 bottom-3 z-20 md:hidden"
            >
              <CraftCard className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-base font-extrabold text-fg">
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
                          {formatDistance(selectedVendor.distanceM)}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {me?.role !== "VENDOR" && (
                      <FavoriteButton vendorId={selectedVendor.id} />
                    )}
                    <button
                      type="button"
                      aria-label="Tutup detail"
                      onClick={() => selectVendor(null)}
                      className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-base text-fg"
                    >
                      <X size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {showRoute && routeQuery.data && (
                  <p className="rounded-xl border border-line bg-lemon px-3 py-2 text-xs font-bold text-ink">
                    Estimasi rute: {formatDistance(routeQuery.data.distanceM)} (sekitar{" "}
                    {routeQuery.data.durationMin} menit)
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRoute((prev) => !prev)}
                    className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line px-3 text-xs font-extrabold shadow-[var(--shadow-craft-sm)] ${
                      showRoute ? "bg-cyan text-ink" : "bg-base text-fg"
                    }`}
                  >
                    <Navigation size={15} strokeWidth={2} aria-hidden="true" />
                    {routeQuery.isFetching
                      ? "Memuat..."
                      : showRoute
                        ? "Tutup Rute"
                        : "Rute di Peta"}
                  </button>
                  {googleMapsUrl && (
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-base px-3 text-xs font-extrabold text-fg shadow-[var(--shadow-craft-sm)]"
                    >
                      <ExternalLink size={15} strokeWidth={2} aria-hidden="true" />
                      Google Maps
                    </a>
                  )}
                </div>

                <Link
                  href={`/umkm/${selectedVendor.id}`}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-1 rounded-xl border border-line bg-tangerine px-4 text-sm font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
                >
                  Lihat Menu &amp; Detail
                  <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
                </Link>
              </CraftCard>
            </motion.section>
          )}
        </AnimatePresence>

        {pickingDemandPoint && (
          <div className="absolute inset-x-3 top-16 z-20 flex items-center justify-between gap-2 rounded-2xl border border-line bg-cyan px-3.5 py-2.5 text-xs font-extrabold text-ink shadow-[var(--shadow-craft)] md:left-auto md:right-16 md:top-16 md:max-w-md">
            <span>Ketuk titik di peta untuk area Request Jajan</span>
            <button
              type="button"
              onClick={() => {
                setPickingDemandPoint(false);
                setMapSheet("demand");
              }}
              className="rounded-lg border border-line bg-white px-2.5 py-1 text-[11px] font-bold text-ink"
            >
              Batal
            </button>
          </div>
        )}

        <BottomSheet
          open={mapSheet === "demand"}
          onClose={() => setMapSheet(null)}
          title="Request Jajan di Sekitarmu"
        >
          <RequestJajanCard
            lat={(demandCoords ?? activeCenter).lat}
            lng={(demandCoords ?? activeCenter).lng}
            onRequestPickPoint={() => {
              setMapSheet(null);
              setPickingDemandPoint(true);
            }}
          />
        </BottomSheet>
      </div>
    </main>
  );
}
