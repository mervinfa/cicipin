"use client";

import type { ReactNode } from "react";

type BadgeTone = "cyan" | "lemon" | "tangerine" | "mint" | "pink" | "white";

export function Badge({
  tone = "white",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  const hasPastelClass =
    /\b(bg-cyan|bg-lemon|bg-tangerine|bg-mint|bg-pink|bg-white)\b/.test(
      className,
    );

  const styles = {
    cyan: "bg-cyan text-ink",
    lemon: "bg-lemon text-ink",
    tangerine: "bg-tangerine text-ink",
    mint: "bg-mint text-ink",
    pink: "bg-pink text-ink",
    white: hasPastelClass ? "bg-card text-ink" : "bg-card text-fg",
  }[tone];

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border border-line px-2.5 py-0.5 text-xs font-bold ${styles} ${className}`}
    >
      {children}
    </span>
  );
}
