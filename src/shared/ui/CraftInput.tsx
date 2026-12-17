"use client";

import type { InputHTMLAttributes } from "react";

type CraftInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string | null;
};

export function CraftInput({
  id,
  label,
  error,
  className = "",
  ...props
}: CraftInputProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={id} className="text-sm font-bold text-ink">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`min-h-11 w-full rounded-lg border-2 border-ink bg-white px-3 py-2 text-sm font-medium text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50 ${className}`}
        {...props}
      />
      {error && <p className="text-xs font-semibold text-danger">{error}</p>}
    </div>
  );
}
