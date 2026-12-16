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
  const bg = {
    cyan: "bg-cyan",
    lemon: "bg-lemon",
    tangerine: "bg-tangerine",
    mint: "bg-mint",
    pink: "bg-pink",
    white: "bg-white",
  }[tone];

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md border-2 border-ink px-2 py-0.5 text-xs font-bold text-ink ${bg} ${className}`}
    >
      {children}
    </span>
  );
}
