"use client";

import type { StockStatus } from "@/shared/contracts";

type LabelTone = StockStatus | "BUKA" | "TUTUP";

const styles: Record<LabelTone, { label: string; className: string }> = {
  TERSEDIA: { label: "Tersedia", className: "bg-mint text-ink border-ink" },
  MENIPIS: { label: "Menipis", className: "bg-lemon text-ink border-ink" },
  HABIS: { label: "Habis", className: "bg-white text-danger border-danger" },
  BUKA: { label: "Buka", className: "bg-mint text-ink border-ink" },
  TUTUP: { label: "Tutup", className: "bg-white text-danger border-danger" },
};

export function StockLabel({
  tone,
  className = "",
}: {
  tone: LabelTone;
  className?: string;
}) {
  const style = styles[tone];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md border-2 px-2 py-0.5 text-xs font-bold ${style.className} ${className}`}
    >
      {style.label}
    </span>
  );
}
