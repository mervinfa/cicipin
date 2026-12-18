"use client";

import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { useFavorites, useToggleFavorite } from "../hooks/useFavorites";

type FavoriteButtonProps = {
  vendorId: string;
  initialFavorited?: boolean;
};

export function FavoriteButton({
  vendorId,
  initialFavorited,
}: FavoriteButtonProps) {
  const favoritesQuery = useFavorites(1, initialFavorited === undefined);
  const derivedFavorited =
    initialFavorited ??
    Boolean(favoritesQuery.data?.items.some((item) => item.id === vendorId));
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const toggleMutation = useToggleFavorite(vendorId);

  useEffect(() => {
    setOptimistic(null);
  }, [vendorId]);

  const favorited = optimistic ?? derivedFavorited;

  const handleClick = () => {
    const next = !favorited;
    setOptimistic(next);
    toggleMutation.mutate(next, {
      onError: () => {
        setOptimistic(null);
      },
      onSuccess: () => {
        setOptimistic(next);
      },
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={toggleMutation.isPending}
      aria-pressed={favorited}
      aria-label={favorited ? "Hapus dari favorit" : "Simpan ke favorit"}
      data-vendor-id={vendorId}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border-2 border-ink text-ink shadow-[var(--shadow-craft-sm)] transition-transform duration-150 active:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50 ${
        favorited ? "bg-pink" : "bg-white"
      }`}
    >
      <Heart
        size={20}
        strokeWidth={2}
        className={favorited ? "fill-ink text-ink" : "text-ink"}
        aria-hidden="true"
      />
    </button>
  );
}
