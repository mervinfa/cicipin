"use client";

import type { StockStatus } from "@/shared/contracts";

type LabelTone = StockStatus | "BUKA" | "TUTUP";

const styles: Record<LabelTone, { label: string; className: string }> = {
  TERSEDIA: { label: "Tersedia", className: "bg-mint text-ink border-line" },
  MENIPIS: { label: "Menipis", className: "bg-lemon text-ink border-line" },
  HABIS: { label: "Habis", className: "bg-card text-danger border-danger/60" },
  BUKA: { label: "Buka", className: "bg-mint text-ink border-line" },
  TUTUP: { label: "Tutup", className: "bg-card text-danger border-danger/60" },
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
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${style.className} ${className}`}
    >
      {style.label}
    </span>
  );
}
