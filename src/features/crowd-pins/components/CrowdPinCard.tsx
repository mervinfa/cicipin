"use client";

import { useState, type FormEvent } from "react";
import { MapPin, ThumbsDown, ThumbsUp } from "lucide-react";
import { Badge, CraftButton, CraftCard, CraftInput } from "@/shared/ui";
import {
  useCreateCrowdPin,
  useVoteCrowdPin,
  type CrowdPinItem,
} from "../hooks/useCrowdPins";

export function CrowdPinReportForm({
  lat,
  lng,
  onSuccess,
}: {
  lat: number;
  lng: number;
  onSuccess?: () => void;
}) {
  const [label, setLabel] = useState("");
  const [note, setNote] = useState("");
  const createPin = useCreateCrowdPin();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (label.trim().length < 2) return;
    createPin.mutate(
      {
        label: label.trim(),
        lat,
        lng,
        ...(note.trim() ? { note: note.trim() } : {}),
      },
      {
        onSuccess: () => {
          setLabel("");
          setNote("");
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
          disabled={label.trim().length < 2}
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
