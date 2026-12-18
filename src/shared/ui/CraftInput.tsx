"use client";

import type { InputHTMLAttributes } from "react";

type CraftInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string | null;
  labelClassName?: string;
};

export function CraftInput({
  id,
  label,
  error,
  labelClassName = "text-fg",
  className = "",
  ...props
}: CraftInputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className={`text-sm font-bold ${labelClassName}`}>
          {label}
        </label>
      )}
      <input
        id={id}
        className={`min-h-11 w-full rounded-xl border border-line bg-card px-3.5 py-2 text-sm font-medium text-fg placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan disabled:opacity-50 ${className}`}
        {...props}
      />
      {error && <p className="text-xs font-semibold text-danger">{error}</p>}
    </div>
  );
}
