"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
};

export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    panelRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-ink/40 transition-opacity duration-200"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title ?? "Panel detail"}
        tabIndex={-1}
        className="relative z-10 max-h-[85dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-2xl border border-line bg-card p-4 pb-8 text-fg shadow-[var(--shadow-craft)] transition-transform duration-200 ease-out focus:outline-none md:rounded-2xl md:pb-6"
      >
        <div
          onPointerDown={(event) => {
            startYRef.current = event.clientY;
          }}
          onPointerUp={(event) => {
            if (startYRef.current !== null && event.clientY - startYRef.current > 45) {
              onClose();
            }
            startYRef.current = null;
          }}
          className="mx-auto mb-3 h-2 w-12 cursor-grab rounded-full bg-muted/30 md:hidden"
        />
        <div className="mb-3 flex items-center justify-between gap-2">
          {title ? <h2 className="text-base font-extrabold text-fg">{title}</h2> : <span />}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line bg-base text-fg transition-transform duration-150 active:translate-x-0.5 active:translate-y-0.5"
          >
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
