"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import type { VendorSummary } from "@/shared/contracts";
import type { LatLng } from "@/shared/lib/geo";

type MapViewInnerProps = {
  vendors?: VendorSummary[];
  center?: LatLng;
  selectedVendorId?: string | null;
  onSelectVendor?: (vendor: VendorSummary) => void;
  onPickLocation?: (coords: LatLng) => void;
};

const DEFAULT_CENTER: LatLng = { lat: -6.9932, lng: 110.4203 };

// Static Lucide SVG paths (no user text interpolated into L.divIcon)
const BIKE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg>`;

const STORE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></svg>`;

const USER_PIN_ICON = L.divIcon({
  className: "bg-transparent border-0",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  html: `<div class="relative flex h-7 w-7 items-center justify-center">
    <span class="absolute inset-0 rounded-full border-2 border-ink bg-cyan/50 animate-[radar_2.2s_cubic-bezier(0,0,0.2,1)_infinite]"></span>
    <span class="relative h-4 w-4 rounded-full border-2 border-ink bg-cyan shadow-[1px_1px_0_0_#0F172A]"></span>
  </div>`,
});

function createVendorIcon(isOpen: boolean, isMobile: boolean, selected: boolean) {
  const ringClass = selected ? "ring-4 ring-lemon scale-110" : "";

  if (isMobile) {
    return L.divIcon({
      className: "bg-transparent border-0",
      iconSize: [44, 44],
      iconAnchor: [22, 22],
      html: `<div class="relative flex h-11 w-11 items-center justify-center">
        <span class="absolute inset-0 rounded-full border-2 border-ink bg-cyan/60 animate-[radar_2.2s_cubic-bezier(0,0,0.2,1)_infinite]"></span>
        <span class="relative flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-tangerine text-ink shadow-[3px_3px_0_0_#0F172A] transition-transform ${ringClass}">${BIKE_SVG}</span>
      </div>`,
    });
  }

  const stationaryClasses = isOpen
    ? "border-ink bg-mint text-ink"
    : "border-danger bg-white text-danger";

  return L.divIcon({
    className: "bg-transparent border-0",
    iconSize: [40, 40],
    iconAnchor: [20, 20],
    html: `<div class="flex h-10 w-10 items-center justify-center rounded-full border-2 ${stationaryClasses} shadow-[3px_3px_0_0_#0F172A] transition-transform ${ringClass}">${STORE_SVG}</div>`,
  });
}

function RecenterMap({ center }: { center: LatLng }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng]);
  }, [center.lat, center.lng, map]);
  return null;
}

function MapClickHandler({
  onPickLocation,
}: {
  onPickLocation?: (coords: LatLng) => void;
}) {
  useMapEvents({
    click(e) {
      if (onPickLocation) {
        onPickLocation({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    },
  });
  return null;
}

export default function MapViewInner({
  vendors = [],
  center = DEFAULT_CENTER,
  selectedVendorId = null,
  onSelectVendor,
  onPickLocation,
}: MapViewInnerProps) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains("dark"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const icons = useMemo(
    () => ({
      openMobile: createVendorIcon(true, true, false),
      openMobileSelected: createVendorIcon(true, true, true),
      openStationary: createVendorIcon(true, false, false),
      openStationarySelected: createVendorIcon(true, false, true),
      closedStationary: createVendorIcon(false, false, false),
      closedStationarySelected: createVendorIcon(false, false, true),
    }),
    [],
  );

  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={15}
      className="z-0 h-full w-full"
      scrollWheelZoom
    >
      <TileLayer
        key={isDark ? "dark" : "light"}
        attribution={
          isDark
            ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
            : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }
        url={
          isDark
            ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        }
      />
      <RecenterMap center={center} />
      <MapClickHandler onPickLocation={onPickLocation} />

      <Marker position={[center.lat, center.lng]} icon={USER_PIN_ICON} />

      {vendors.map((vendor) => {
        if (!vendor.location) return null;
        const selected = vendor.id === selectedVendorId;
        const icon =
          vendor.mobility === "MOBILE"
            ? selected
              ? icons.openMobileSelected
              : icons.openMobile
            : vendor.isOpen
              ? selected
                ? icons.openStationarySelected
                : icons.openStationary
              : selected
                ? icons.closedStationarySelected
                : icons.closedStationary;

        return (
          <Marker
            key={vendor.id}
            position={[vendor.location.lat, vendor.location.lng]}
            icon={icon}
            eventHandlers={{
              click: () => onSelectVendor?.(vendor),
            }}
          />
        );
      })}
    </MapContainer>
  );
}
