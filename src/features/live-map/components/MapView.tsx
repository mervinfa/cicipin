"use client";

import dynamic from "next/dynamic";

export const MapView = dynamic(() => import("./MapViewInner"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-ice" />,
});

