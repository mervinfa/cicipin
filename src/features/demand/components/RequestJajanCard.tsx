"use client";

import { useState, type FormEvent } from "react";
import { Flame, MapPin, Trash2 } from "lucide-react";
import { Badge, CraftButton, CraftCard, CraftInput, Skeleton } from "@/shared/ui";
import {
  useCreateDemandPin,
  useDeleteDemandPin,
  useMyDemandPins,
} from "../hooks/useDemand";

export function RequestJajanCard({
  lat,
  lng,
  onRequestPickPoint,
}: {
  lat: number;
  lng: number;
  onRequestPickPoint?: () => void;
}) {
  const [foodQuery, setFoodQuery] = useState("");
  const [note, setNote] = useState("");
  const myPins = useMyDemandPins();
  const createPin = useCreateDemandPin();
  const deletePin = useDeleteDemandPin();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (foodQuery.trim().length < 2) return;
    createPin.mutate(
      {
        foodQuery: foodQuery.trim(),
        lat,
        lng,
        ...(note.trim() ? { note: note.trim() } : {}),
      },
      {
        onSuccess: () => {
          setFoodQuery("");
          setNote("");
        },
      },
    );
  };

  return (
    <CraftCard className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Flame size={20} strokeWidth={2} aria-hidden="true" />
          <h2 className="text-base font-extrabold text-ink">Request Jajan</h2>
        </div>
        <Badge className="bg-pink">Berlaku 3 jam</Badge>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <CraftInput
          label="Jajanan yang dicari"
          placeholder="Contoh: batagor, cilok, es cendol"
          minLength={2}
          maxLength={30}
          value={foodQuery}
          onChange={(e) => setFoodQuery(e.target.value)}
          required
        />
        <CraftInput
          label="Catatan opsional"
          placeholder="Contoh: sekitar gang kos"
          maxLength={100}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-base p-2.5">
          <span className="text-xs font-semibold text-fg">
            Titik area: {lat.toFixed(5)}, {lng.toFixed(5)}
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
        {createPin.isError ? (
          <p className="text-xs font-semibold text-danger">
            {createPin.error instanceof Error
              ? createPin.error.message
              : "Gagal mengirim Request Jajan."}
          </p>
        ) : null}
        <CraftButton
          type="submit"
          isLoading={createPin.isPending}
          disabled={foodQuery.trim().length < 2}
        >
          Tandai Permintaan
        </CraftButton>
      </form>

      <div className="space-y-2 border-t-2 border-ink pt-3">
        <p className="text-xs font-bold text-muted">Request aktif milikmu (maks. 3)</p>
        {myPins.isLoading ? (
          <Skeleton className="h-12 w-full" />
        ) : myPins.isError ? (
          <p className="text-xs font-semibold text-danger">Gagal memuat daftar request.</p>
        ) : !myPins.data || myPins.data.length === 0 ? (
          <p className="text-xs text-muted">Belum ada request aktif.</p>
        ) : (
          <ul className="space-y-2">
            {myPins.data.map((pin) => (
              <li
                key={pin.id}
                className="flex items-center justify-between gap-2 rounded-lg border-2 border-ink bg-base px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">{pin.foodQuery}</p>
                  {pin.note ? (
                    <p className="truncate text-xs text-muted">{pin.note}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  aria-label={`Hapus request ${pin.foodQuery}`}
                  disabled={deletePin.isPending}
                  onClick={() => deletePin.mutate(pin.id)}
                  className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-white text-danger"
                >
                  <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </CraftCard>
  );
}
