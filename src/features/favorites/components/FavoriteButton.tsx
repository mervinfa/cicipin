"use client";

import { Heart } from "lucide-react";

type FavoriteButtonProps = {
  vendorId: string;
  initialFavorited?: boolean;
};

export function FavoriteButton({
  vendorId,
  initialFavorited = false,
}: FavoriteButtonProps) {
  return (
    <button
      type="button"
      aria-label={initialFavorited ? "Hapus dari favorit" : "Simpan ke favorit"}
      data-vendor-id={vendorId}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-ink hover:bg-surface"
    >
      <Heart size={20} className={initialFavorited ? "fill-closed text-closed" : ""} />
    </button>
  );
}

