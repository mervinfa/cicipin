"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

type ToastVariant = "info" | "success" | "danger";

type ToastProps = {
  message: string | null;
  variant?: ToastVariant;
  onDismiss: () => void;
  durationMs?: number;
};

const variantClasses: Record<ToastVariant, string> = {
  info: "bg-lemon text-ink border-ink",
  success: "bg-mint text-ink border-ink",
  danger: "bg-white text-danger border-danger",
};

export function Toast({
  message,
  variant = "info",
  onDismiss,
  durationMs = 3500,
}: ToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(timer);
  }, [message, durationMs, onDismiss]);

  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-20 z-50 mx-auto max-w-md md:bottom-6"
    >
      <div
        className={`flex items-center justify-between gap-3 rounded-lg border-2 px-4 py-3 text-sm font-semibold shadow-[var(--shadow-craft)] transition-opacity duration-150 ${variantClasses[variant]}`}
      >
        <span>{message}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border-2 border-ink bg-white text-ink"
        >
          <X size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
