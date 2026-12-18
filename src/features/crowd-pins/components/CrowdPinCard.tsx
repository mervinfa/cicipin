"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, MapPin, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { Badge, CraftButton, CraftCard, CraftInput } from "@/shared/ui";
import {
  useCreateCrowdPin,
  useVoteCrowdPin,
  type CrowdPinItem,
} from "../hooks/useCrowdPins";

export function CrowdPinReportForm({
  lat,
  lng,
  onRequestPickPoint,
  onSuccess,
}: {
  lat: number;
  lng: number;
  onRequestPickPoint?: () => void;
  onSuccess?: () => void;
}) {
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const createPin = useCreateCrowdPin();

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("purpose", "THREAD");
      const res = await fetch("/api/uploads", { method: "POST", body: formData });
      const json = (await res.json()) as {
        data?: { url?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.data?.url) {
        setUploadError(json.error?.message ?? "Gagal mengunggah foto.");
        return;
      }
      setImageUrl(json.data.url);
    } catch {
      setUploadError("Gagal mengunggah foto.");
    } finally {
      setUploading(false);
    }
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (label.trim().length < 2) return;
    createPin.mutate(
      {
        label: label.trim(),
        lat,
        lng,
        ...(note.trim() ? { note: note.trim() } : {}),
        ...(imageUrl ? { imageUrl } : {}),
      },
      {
        onSuccess: () => {
          setLabel("");
          setNote("");
          setImageUrl(null);
          onSuccess?.();
        },
      },
    );
  };

  return (
    <CraftCard className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin size={18} strokeWidth={2} aria-hidden="true" />
          <h2 className="text-sm font-extrabold text-ink">Lapor Pedagang di Sini</h2>
        </div>
        <Badge className="bg-lemon">Laporan warga · 45 mnt</Badge>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <CraftInput
          label="Nama atau jenis pedagang"
          placeholder="Contoh: Abang Siomay gerobak biru"
          minLength={2}
          maxLength={60}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          required
        />
        <CraftInput
          label="Catatan lokasi opsional"
          placeholder="Contoh: Dekat pos satpam"
          maxLength={100}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-base p-2.5">
          <span className="text-xs font-semibold text-fg">
            Titik: {lat.toFixed(5)}, {lng.toFixed(5)}
          </span>
          {onRequestPickPoint && (
            <button
              type="button"
              onClick={onRequestPickPoint}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-line bg-cyan px-2.5 text-xs font-extrabold text-ink"
            >
              <MapPin size={14} strokeWidth={2} aria-hidden="true" />
              Pilih di Peta
            </button>
          )}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="crowd-photo-upload"
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-line bg-base px-3 text-xs font-bold text-fg"
          >
            <ImagePlus size={16} strokeWidth={2} aria-hidden="true" />
            {uploading ? "Mengunggah foto..." : "Tambah Foto Pedagang (Opsional)"}
          </label>
          <input
            id="crowd-photo-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleUpload}
            className="sr-only"
          />
          {imageUrl && (
            <div className="relative overflow-hidden rounded-xl border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt="Preview pedagang"
                className="max-h-40 w-full object-cover"
              />
              <button
                type="button"
                aria-label="Hapus foto"
                onClick={() => setImageUrl(null)}
                className="absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-full border border-line bg-card/90 text-fg"
              >
                <X size={14} strokeWidth={2} />
              </button>
            </div>
          )}
          {uploadError && <p className="text-xs font-semibold text-danger">{uploadError}</p>}
        </div>

        {createPin.isError ? (
          <p className="text-xs font-semibold text-danger">
            {createPin.error instanceof Error
              ? createPin.error.message
              : "Gagal mengirim laporan."}
          </p>
        ) : null}
        <CraftButton
          type="submit"
          isLoading={createPin.isPending}
          disabled={label.trim().length < 2 || uploading}
        >
          Tandai di Peta
        </CraftButton>
      </form>
    </CraftCard>
  );
}

export function CrowdPinStatusCard({ pin }: { pin: CrowdPinItem }) {
  const voteMutation = useVoteCrowdPin();

  return (
    <CraftCard className="space-y-2.5 border-dashed">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-extrabold text-ink">{pin.label}</p>
          {pin.note ? <p className="text-xs text-muted">{pin.note}</p> : null}
        </div>
        <Badge className="bg-lemon">Laporan warga (belum terverifikasi)</Badge>
      </div>
      {pin.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={pin.imageUrl}
          alt={pin.label}
          className="max-h-48 w-full rounded-xl border border-line object-cover"
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <CraftButton
          type="button"
          variant="secondary"
          disabled={voteMutation.isPending}
          onClick={() => voteMutation.mutate({ pinId: pin.id, isPresent: true })}
        >
          <ThumbsUp size={16} strokeWidth={2} className="mr-1.5" aria-hidden="true" />
          Masih ada ({pin.presentVotes})
        </CraftButton>
        <CraftButton
          type="button"
          variant="secondary"
          disabled={voteMutation.isPending}
          onClick={() => voteMutation.mutate({ pinId: pin.id, isPresent: false })}
        >
          <ThumbsDown size={16} strokeWidth={2} className="mr-1.5" aria-hidden="true" />
          Sudah pergi ({pin.absentVotes})
        </CraftButton>
      </div>
    </CraftCard>
  );
}
