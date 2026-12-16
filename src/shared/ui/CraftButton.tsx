"use client";

import type { ButtonHTMLAttributes } from "react";

type CraftButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "accent";
  isLoading?: boolean;
};

export function CraftButton({
  variant = "primary",
  isLoading = false,
  disabled,
  className = "",
  children,
  ...props
}: CraftButtonProps) {
  const base =
    "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border-2 border-ink px-4 py-2 text-sm font-bold text-ink shadow-[var(--shadow-craft)] transition-transform duration-150 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[var(--shadow-craft-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-50";

  const bg = {
    primary: "bg-tangerine",
    secondary: "bg-white",
    accent: "bg-cyan",
  }[variant];

  return (
    <button
      disabled={disabled || isLoading}
      className={`${base} ${bg} ${className}`}
      {...props}
    >
      {isLoading ? "Memproses..." : children}
    </button>
  );
}
