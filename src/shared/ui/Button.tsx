"use client";

import type { ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  isLoading?: boolean;
};

export function Button({
  variant = "primary",
  isLoading = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky disabled:cursor-not-allowed disabled:opacity-50";
  const styles = {
    primary: "bg-brand text-white hover:opacity-90",
    secondary: "border border-brand text-brand bg-white hover:bg-surface",
    ghost: "text-ink hover:bg-ice/40",
  }[variant];

  return (
    <button
      disabled={disabled || isLoading}
      className={`${base} ${styles} ${className}`}
      {...props}
    >
      {isLoading ? "Memproses..." : children}
    </button>
  );
}

