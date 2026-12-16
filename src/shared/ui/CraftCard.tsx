"use client";

import type { ReactNode } from "react";

type CraftCardProps = {
  variant?: "default" | "highlight";
  className?: string;
  children: ReactNode;
};

export function CraftCard({
  variant = "default",
  className = "",
  children,
}: CraftCardProps) {
  const bg = variant === "highlight" ? "bg-lemon" : "bg-white";
  return (
    <div
      className={`rounded-xl border-2 border-ink p-4 shadow-[var(--shadow-craft)] ${bg} ${className}`}
    >
      {children}
    </div>
  );
}
