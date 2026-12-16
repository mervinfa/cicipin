"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPinCheck, Power, Radar, RefreshCw, Upload } from "lucide-react";
import type { FoodCategory, MobilityType } from "@/shared/contracts";
import { haversineMeters, type LatLng } from "@/shared/lib/geo";
import {
  CraftButton,
  CraftCard,
  CraftInput,
  Logo,
  Skeleton,
  StockLabel,
} from "@/shared/ui";

type VendorProfileData = {
  id: string;
  businessName: string;
  description: string | null;
  category: FoodCategory;
  mobility: MobilityType;
  photoUrl: string | null;
  addressNote: string | null;
  baseLat: number | null;
  baseLng: number | null;
  liveNote: string | null;
  isOpen: boolean;
  shareExpiresAt: string | null;
};

type VendorMeResponse = {
  data: VendorProfileData;
  serverTime: string;
};

const DURATIONS = [1, 2, 4] as const;

function formatCountdown(expiresAtIso: string | null, nowMs: number): string {
  if (!expiresAtIso) return "00:00:00";
  const total = Math.max(0, Math.floor((Date.parse(expiresAtIso) - nowMs) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

export function VendorDashboardClient() {
  const queryClient = useQueryClient();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedHours, setSelectedHours] = useState<(typeof DURATIONS)[number]>(2);
  const [checkinNote, setCheckinNote] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [businessName, setBusinessName] = useState("");
  const [description, setDescription] = useState("");
  const [addressNote, setAddressNote] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [profileInitialized, setProfileInitialized] = useState(false);

  const lastSentAtRef = useRef<number>(0);
  const lastSentPosRef = useRef<LatLng | null>(null);

  const query = useQuery({
    queryKey: ["vendor-me"],
    queryFn: async () => {
      const res = await fetch("/api/vendors/me");
      if (!res.ok) {
        const errJson = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        throw new Error(errJson?.error?.message ?? "Gagal memuat profil lapak.");
      }
      return (await res.json()) as VendorMeResponse;
    },
  });

  const vendor = query.data?.data;

  useEffect(() => {
    if (vendor && !profileInitialized) {
      setBusinessName(vendor.businessName);
      setDescription(vendor.description ?? "");
      setAddressNote(vendor.addressNote ?? "");
      setPhotoUrl(vendor.photoUrl);
      setCheckinNote(vendor.liveNote ?? "");
      setProfileInitialized(true);
    }
  }, [vendor, profileInitialized]);

  useEffect(() => {
    if (!vendor?.shareExpiresAt || !vendor.isOpen) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [vendor?.shareExpiresAt, vendor?.isOpen]);

  useEffect(() => {
    if (!vendor || vendor.mobility !== "MOBILE" || !vendor.isOpen) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const now = Date.now();
        const nextPos: LatLng = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        const accuracyM = pos.coords.accuracy;
        if (accuracyM > 200) return;

        const elapsed = now - lastSentAtRef.current;
        const moved = lastSentPosRef.current
          ? haversineMeters(lastSentPosRef.current, nextPos)
          : Infinity;

        if (elapsed < 60_000 || moved <= 25) return;

        lastSentAtRef.current = now;
        lastSentPosRef.current = nextPos;

        await fetch("/api/vendors/me/share/location", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lat: nextPos.lat,
            lng: nextPos.lng,
            accuracyM,
          }),
        }).catch(() => undefined);
      },
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 30_000 },
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [vendor]);

  async function handleStartShare() {
    setActionError(null);
    setActionSuccess(null);

    if (!navigator.geolocation) {
      setActionError("Perangkat tidak mendukung geolocation.");
      return;
    }

    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch("/api/vendors/me/share", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              durationHours: selectedHours,
              accuracyM: pos.coords.accuracy,
              ...(checkinNote.trim() ? { note: checkinNote.trim() } : {}),
            }),
          });
          const json = (await res.json()) as { error?: { message?: string } };
          if (!res.ok) {
            setActionError(json.error?.message ?? "Gagal mengaktifkan Live Radar.");
            return;
          }
          lastSentAtRef.current = Date.now();
          lastSentPosRef.current = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          setActionSuccess(`Live Radar aktif selama ${selectedHours} jam.`);
          await queryClient.invalidateQueries({ queryKey: ["vendor-me"] });
        } catch {
          setActionError("Gagal mengaktifkan Live Radar.");
        } finally {
          setBusy(false);
        }
      },
      () => {
        setActionError("Izin lokasi ditolak. Aktifkan GPS untuk Live Radar.");
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function handleCheckinLocation() {
    setActionError(null);
    setActionSuccess(null);

    if (!navigator.geolocation) {
      setActionError("Perangkat tidak mendukung geolocation.");
      return;
    }

    setBusy(true);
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
              note: checkinNote.trim(),
            }),
          });
          const json = (await res.json()) as { error?: { message?: string } };
          if (!res.ok) {
            setActionError(json.error?.message ?? "Gagal check-in lokasi.");
            return;
          }
          lastSentAtRef.current = Date.now();
          lastSentPosRef.current = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          setActionSuccess("Lokasi check-in diperbarui.");
          await queryClient.invalidateQueries({ queryKey: ["vendor-me"] });
        } catch {
          setActionError("Gagal check-in lokasi.");
        } finally {
          setBusy(false);
        }
      },
      () => {
        setActionError("Izin lokasi ditolak.");
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  async function handleStopShare() {
    setActionError(null);
    setActionSuccess(null);
    setBusy(true);
    try {
      const res = await fetch("/api/vendors/me/share", { method: "DELETE" });
      if (!res.ok) {
        setActionError("Gagal mematikan radar.");
        return;
      }
      setActionSuccess("Live Radar dimatikan.");
      await queryClient.invalidateQueries({ queryKey: ["vendor-me"] });
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleStationary(nextOpen: boolean) {
    setActionError(null);
    setActionSuccess(null);
    setBusy(true);
    try {
      const res = await fetch("/api/vendors/me/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOpen: nextOpen }),
      });
      if (!res.ok) {
        setActionError("Gagal mengubah status buka.");
        return;
      }
      setActionSuccess(nextOpen ? "Lapak sekarang Buka." : "Lapak sekarang Tutup.");
      await queryClient.invalidateQueries({ queryKey: ["vendor-me"] });
    } finally {
      setBusy(false);
    }
  }

  async function handleUploadPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionError(null);
    setActionSuccess(null);
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", "PROFILE");

      const res = await fetch("/api/uploads", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        data?: { url?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.url) {
        setActionError(json.error?.message ?? "Gagal mengunggah foto.");
        return;
      }
      setPhotoUrl(json.data.url);
      setActionSuccess("Foto berhasil diunggah. Klik Simpan Profil untuk menerapkan.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setActionError(null);
    setActionSuccess(null);
    setBusy(true);
    try {
      const res = await fetch("/api/vendors/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          description: description.trim() ? description.trim() : null,
          addressNote: addressNote.trim() ? addressNote.trim() : null,
          ...(photoUrl ? { photoUrl } : {}),
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setActionError(json.error?.message ?? "Gagal menyimpan profil.");
        return;
      }
      setActionSuccess("Profil usaha berhasil disimpan.");
      await queryClient.invalidateQueries({ queryKey: ["vendor-me"] });
    } finally {
      setBusy(false);
    }
  }

  if (query.isLoading) {
    return (
      <main className="mx-auto max-w-2xl space-y-4 p-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-64 w-full" />
      </main>
    );
  }

  if (query.isError || !vendor) {
    return (
      <main className="mx-auto max-w-2xl p-4">
        <CraftCard className="text-center">
          <p className="text-sm font-bold text-danger">
            {query.error instanceof Error
              ? query.error.message
              : "Gagal memuat dasbor lapak."}
          </p>
          <CraftButton
            type="button"
            variant="secondary"
            onClick={() => query.refetch()}
            className="mt-4"
          >
            <RefreshCw size={16} strokeWidth={2} className="mr-2" aria-hidden="true" />
            Coba Lagi
          </CraftButton>
        </CraftCard>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-4">
      <header className="flex items-center justify-between border-b-2 border-ink pb-3">
        <div className="flex items-center gap-3">
          <Logo />
          <div>
            <h1 className="text-lg font-extrabold text-ink">Dasbor Lapak</h1>
            <p className="text-xs font-medium text-muted">{vendor.businessName}</p>
          </div>
        </div>
        <StockLabel tone={vendor.isOpen ? "BUKA" : "TUTUP"} />
      </header>

      {actionError && (
        <p
          role="alert"
          className="rounded-lg border-2 border-danger bg-white px-4 py-3 text-xs font-bold text-danger"
        >
          {actionError}
        </p>
      )}
      {actionSuccess && (
        <p className="rounded-lg border-2 border-ink bg-mint px-4 py-3 text-xs font-bold text-ink">
          {actionSuccess}
        </p>
      )}

      {vendor.mobility === "MOBILE" ? (
        <CraftCard variant="highlight" className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="relative flex size-12 shrink-0 items-center justify-center">
              {vendor.isOpen && (
                <span
                  className="absolute inset-0 rounded-full border-2 border-ink bg-cyan/60 animate-[radar_2.2s_cubic-bezier(0,0,0.2,1)_infinite]"
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative flex size-12 items-center justify-center rounded-full border-2 border-ink text-ink ${
                  vendor.isOpen ? "bg-tangerine" : "bg-white"
                }`}
              >
                <Radar size={24} strokeWidth={2} aria-hidden="true" />
              </span>
            </span>
            <div className="flex flex-col">
              <h2 className="text-lg font-extrabold text-ink">Live Radar</h2>
              <p className="text-sm font-semibold text-ink">
                {vendor.isOpen
                  ? "Aktif, pembeli bisa melihatmu"
                  : "Nonaktif, kamu tidak terlihat"}
              </p>
            </div>
          </div>

          {vendor.isOpen ? (
            <>
              <div className="flex flex-col items-center gap-1 rounded-xl border-2 border-ink bg-white px-4 py-4">
                <span className="text-xs font-bold uppercase tracking-wide text-muted">
                  Sisa waktu siaran
                </span>
                <span
                  className="font-mono text-4xl font-extrabold tabular-nums text-ink"
                  role="timer"
                  aria-live="off"
                >
                  {formatCountdown(vendor.shareExpiresAt, nowMs)}
                </span>
                {vendor.liveNote && (
                  <span className="text-xs font-semibold text-muted">
                    Catatan: {vendor.liveNote}
                  </span>
                )}
              </div>

              <CraftInput
                id="checkin-note"
                label="Catatan Check-in (Opsional)"
                placeholder="Misal: Depan gerbang kampus"
                maxLength={100}
                value={checkinNote}
                onChange={(e) => setCheckinNote(e.target.value)}
              />

              <CraftButton
                type="button"
                variant="accent"
                disabled={busy}
                onClick={handleCheckinLocation}
                className="min-h-14 w-full text-base"
              >
                <MapPinCheck size={20} strokeWidth={2} className="mr-2" aria-hidden="true" />
                Check-in Lokasi Sekarang
              </CraftButton>

              <CraftButton
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={handleStopShare}
                className="w-full text-danger border-danger"
              >
                <Power size={18} strokeWidth={2} className="mr-2" aria-hidden="true" />
                Matikan Radar
              </CraftButton>
            </>
          ) : (
            <>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm font-bold text-ink">
                  Berapa lama kamu keliling?
                </legend>
                <div className="flex gap-2">
                  {DURATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedHours(d)}
                      className={`min-h-11 flex-1 rounded-full border-2 border-ink text-sm font-bold transition-colors ${
                        selectedHours === d
                          ? "bg-ink text-white"
                          : "bg-white text-ink shadow-[var(--shadow-craft)]"
                      }`}
                    >
                      {d} Jam
                    </button>
                  ))}
                </div>
              </fieldset>

              <CraftInput
                id="start-note"
                label="Catatan Lokasi Awal (Opsional)"
                placeholder="Misal: Sekitar Taman Kota"
                maxLength={100}
                value={checkinNote}
                onChange={(e) => setCheckinNote(e.target.value)}
              />

              <CraftButton
                type="button"
                disabled={busy}
                onClick={handleStartShare}
                className="min-h-14 w-full text-base"
              >
                <Radar size={20} strokeWidth={2} className="mr-2" aria-hidden="true" />
                Buka &amp; Bagikan Lokasi
              </CraftButton>
            </>
          )}

          <p className="text-xs font-medium text-ink">
            Posisi diperbarui otomatis selama halaman ini terbuka saat berpindah lebih dari 25 meter.
          </p>
        </CraftCard>
      ) : (
        <CraftCard className="space-y-3">
          <h2 className="text-sm font-extrabold text-ink">Status Operasional</h2>
          <CraftButton
            type="button"
            disabled={busy}
            variant={vendor.isOpen ? "secondary" : "primary"}
            onClick={() => handleToggleStationary(!vendor.isOpen)}
            className="w-full"
          >
            {vendor.isOpen ? "Tutup Lapak Sekarang" : "Buka Lapak Sekarang"}
          </CraftButton>
        </CraftCard>
      )}

      <CraftCard>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <h2 className="text-sm font-extrabold text-ink">Profil Usaha</h2>

          <CraftInput
            id="dash-biz"
            label="Nama Usaha"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            required
          />

          <CraftInput
            id="dash-desc"
            label="Deskripsi"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <CraftInput
            id="dash-addr"
            label="Patokan Lokasi"
            value={addressNote}
            onChange={(e) => setAddressNote(e.target.value)}
          />

          <div>
            <span className="mb-1 block text-sm font-bold text-ink">
              Foto Usaha (JPEG/PNG/WebP, maks 4 MB)
            </span>
            <label
              htmlFor="dash-photo"
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-2 border-ink bg-white px-4 text-xs font-bold text-ink shadow-[var(--shadow-craft)]"
            >
              <Upload size={16} strokeWidth={2} aria-hidden="true" />
              Pilih Foto Baru
            </label>
            <input
              id="dash-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleUploadPhoto}
              className="sr-only"
            />
            {photoUrl && (
              <p className="mt-1 truncate text-xs font-medium text-muted">
                Foto terunggah: {photoUrl}
              </p>
            )}
          </div>

          <CraftButton type="submit" isLoading={busy} className="w-full">
            Simpan Profil
          </CraftButton>
        </form>
      </CraftCard>
    </main>
  );
}
