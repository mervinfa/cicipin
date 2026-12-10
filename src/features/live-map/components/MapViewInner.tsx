"use client";

import type { VendorSummary } from "@/shared/contracts";

type MapViewInnerProps = {
  vendors?: VendorSummary[];
  center?: { lat: number; lng: number };
  onSelectVendor?: (vendor: VendorSummary) => void;
};

export default function MapViewInner({ vendors = [] }: MapViewInnerProps) {
  return (
    <div className="flex h-full w-full items-center justify-center rounded-xl border border-slate-200 bg-surface p-4 text-sm text-slate-600">
      Peta interaktif siap dipasang ({vendors.length} lapak).
    </div>
  );
}

