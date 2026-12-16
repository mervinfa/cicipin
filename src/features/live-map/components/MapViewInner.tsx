"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import {
  CircleMarker,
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

function createVendorIcon(isOpen: boolean, isMobile: boolean, selected: boolean) {
  const ringClass = selected ? "ring-4 ring-lemon scale-110" : "";

  if (isMobile) {
    return L.divIcon({
      className: "bg-transparent border-0",
      iconSize: [44, 44],
      iconAnchor: [22, 22],
      html: `<div class="relative flex h-11 w-11 items-center justify-center">
        <span class="absolute inset-0 rounded-full border-2 border-ink bg-cyan/60 animate-[radar_2.2s_cubic-bezier(0,0,0.2,1)_infinite]"></span>
        <span class="relative h-7 w-7 rounded-full border-2 border-ink bg-tangerine shadow-[3px_3px_0_0_#0F172A] transition-transform ${ringClass}"></span>
      </div>`,
    });
  }

  const stationaryClasses = isOpen
    ? "border-ink bg-mint"
    : "border-danger bg-white";

  return L.divIcon({
    className: "bg-transparent border-0",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    html: `<div class="h-8 w-8 rounded-full border-2 ${stationaryClasses} shadow-[3px_3px_0_0_#0F172A] transition-transform ${ringClass}"></div>`,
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
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <RecenterMap center={center} />
      <MapClickHandler onPickLocation={onPickLocation} />

      <CircleMarker
        center={[center.lat, center.lng]}
        radius={8}
        pathOptions={{
          color: "var(--color-ink)",
          weight: 2,
          fillColor: "var(--color-cyan)",
          fillOpacity: 1,
        }}
      />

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
