"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { memo, useEffect, useRef } from "react";
import {
  Circle,
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import type { CrowdPinItem } from "@/features/crowd-pins";
import type { DemandHeatmapCell, DemandPinItem } from "@/features/demand";
import type { FoodCategory, VendorSummary } from "@/shared/contracts";
import { haversineMeters, type LatLng } from "@/shared/lib/geo";

type MapViewInnerProps = {
  vendors?: VendorSummary[];
  crowdPins?: CrowdPinItem[];
  demandCells?: DemandHeatmapCell[];
  myDemandPins?: DemandPinItem[];
  center?: LatLng;
  recenterTrigger?: number;
  selectedVendorId?: string | null;
  routePositions?: [number, number][];
  routeIsFallback?: boolean;
  onSelectVendor?: (vendor: VendorSummary) => void;
  onSelectCrowdPin?: (pin: CrowdPinItem) => void;
  onPickLocation?: (coords: LatLng) => void;
};

const DEFAULT_CENTER: LatLng = { lat: -6.9932, lng: 110.4203 };

// Static Lucide SVG paths per food category (zero user text interpolated into L.divIcon)
const CATEGORY_SVGS: Record<FoodCategory, string> = {
  JAJANAN_RINGAN: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><path d="M8.5 8.5v.01"/><path d="M16 15.5v.01"/><path d="M12 12v.01"/><path d="M11 17v.01"/><path d="M7 14v.01"/></svg>`,
  MAKANAN_BERAT: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>`,
  MINUMAN: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8"/><path d="M5 8h14"/><path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0"/><path d="m12 8 1-6h2"/></svg>`,
  KUE_ROTI: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.6 13.11 5.79-3.21c1.89-1.05 4.79 1.78 3.71 3.71l-3.22 5.81C8.8 23.16.79 15.23 4.6 13.11Z"/><path d="m10.5 9.5-1-2.29C9.2 6.48 8.8 6 8 6H4.5C2.79 6 2 6.5 2 8.5a7.71 7.71 0 0 0 2 4.83"/><path d="M8 6c0-1.55.24-4-2-4-2 0-2.5 2.17-2.5 4"/><path d="m14.5 13.5 2.29 1c.73.3 1.21.7 1.21 1.5v3.5c0 1.71-.5 2.5-2.5 2.5a7.71 7.71 0 0 1-4.83-2"/><path d="M18 16c1.55 0 4-.24 4 2 0 2-2.17 2.5-4 2.5"/></svg>`,
  LAINNYA: `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/></svg>`,
};

const USER_PIN_ICON = L.divIcon({
  className: "bg-transparent border-0",
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  html: `<div class="relative flex h-7 w-7 items-center justify-center">
    <span class="absolute inset-0 rounded-full border-2 border-ink bg-cyan/50 animate-[radar_2.2s_cubic-bezier(0,0,0.2,1)_infinite]"></span>
    <span class="relative h-4 w-4 rounded-full border-2 border-ink bg-cyan shadow-[1px_1px_0_0_#0F172A]"></span>
  </div>`,
});

const CROWD_PIN_ICON = L.divIcon({
  className: "bg-transparent border-0",
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  html: `<div class="flex h-9 w-9 items-center justify-center rounded-full border-2 border-dashed border-ink bg-tangerine text-ink shadow-sm">
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>
  </div>`,
});

const iconCache = new Map<string, L.DivIcon>();

function getVendorIcon(
  category: FoodCategory,
  isOpen: boolean,
  isMobile: boolean,
  selected: boolean,
): L.DivIcon {
  const key = `${category}-${isOpen ? "open" : "closed"}-${isMobile ? "m" : "s"}-${selected ? "1" : "0"}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const svg = CATEGORY_SVGS[category] ?? CATEGORY_SVGS.LAINNYA;
  const ringClass = selected ? "ring-4 ring-lemon scale-110" : "";

  let icon: L.DivIcon;

  if (!isOpen) {
    icon = L.divIcon({
      className: "bg-transparent border-0",
      iconSize: [44, 48],
      iconAnchor: [22, 24],
      html: `<div class="relative flex flex-col items-center opacity-65 grayscale">
        <span class="flex h-9 w-9 items-center justify-center rounded-full border border-danger bg-white text-danger shadow-sm transition-transform ${ringClass}">${svg}</span>
        <span class="-mt-1.5 rounded-full border border-danger bg-white px-1.5 text-[9px] font-extrabold leading-tight text-danger">Tutup</span>
      </div>`,
    });
  } else if (isMobile) {
    icon = L.divIcon({
      className: "bg-transparent border-0",
      iconSize: [44, 44],
      iconAnchor: [22, 22],
      html: `<div class="relative flex h-11 w-11 items-center justify-center">
        <span class="absolute inset-0 rounded-full border border-ink/40 bg-cyan/50 animate-[radar_2.2s_cubic-bezier(0,0,0.2,1)_infinite]"></span>
        <span class="relative flex h-10 w-10 items-center justify-center rounded-full border border-ink/80 bg-tangerine text-ink shadow-md transition-transform ${ringClass}">${svg}</span>
      </div>`,
    });
  } else {
    icon = L.divIcon({
      className: "bg-transparent border-0",
      iconSize: [40, 40],
      iconAnchor: [20, 20],
      html: `<div class="flex h-10 w-10 items-center justify-center rounded-full border border-ink/80 bg-mint text-ink shadow-md transition-transform ${ringClass}">${svg}</div>`,
    });
  }

  iconCache.set(key, icon);
  return icon;
}

function RecenterMap({
  center,
  recenterTrigger = 0,
  routePositions,
}: {
  center: LatLng;
  recenterTrigger?: number;
  routePositions?: [number, number][];
}) {
  const map = useMap();
  const lastCenteredRef = useRef<LatLng | null>(null);
  const lastTriggerRef = useRef(0);

  useEffect(() => {
    if (routePositions && routePositions.length >= 2) {
      map.fitBounds(routePositions, { padding: [48, 48], maxZoom: 16 });
      return;
    }

    if (recenterTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = recenterTrigger;
      lastCenteredRef.current = center;
      map.setView([center.lat, center.lng], Math.max(map.getZoom(), 15), {
        animate: true,
      });
      return;
    }

    const prev = lastCenteredRef.current;
    if (!prev || haversineMeters(prev, center) > 150) {
      lastCenteredRef.current = center;
      map.setView([center.lat, center.lng], map.getZoom(), { animate: true });
    }
  }, [center, recenterTrigger, routePositions, map]);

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

const MapViewInner = memo(function MapViewInner({
  vendors = [],
  crowdPins = [],
  demandCells = [],
  myDemandPins = [],
  center = DEFAULT_CENTER,
  recenterTrigger = 0,
  selectedVendorId = null,
  routePositions,
  routeIsFallback = false,
  onSelectVendor,
  onSelectCrowdPin,
  onPickLocation,
}: MapViewInnerProps) {
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={15}
      zoomControl={false}
      attributionControl={false}
      className="z-0 h-full w-full"
      scrollWheelZoom
    >
      <ZoomControl position="bottomright" />
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <RecenterMap
        center={center}
        recenterTrigger={recenterTrigger}
        routePositions={routePositions}
      />
      <MapClickHandler onPickLocation={onPickLocation} />

      {routePositions && routePositions.length >= 2 && (
        <>
          <Polyline
            positions={routePositions}
            pathOptions={{
              color: "#FFFFFF",
              weight: 9,
              opacity: 0.9,
              ...(routeIsFallback ? { dashArray: "8 8" } : {}),
            }}
          />
          <Polyline
            positions={routePositions}
            pathOptions={{
              color: "#2563EB",
              weight: 5,
              opacity: 0.95,
              ...(routeIsFallback ? { dashArray: "8 8" } : {}),
            }}
          />
        </>
      )}

      <Marker position={[center.lat, center.lng]} icon={USER_PIN_ICON} />

      {vendors.map((vendor) => {
        if (!vendor.location) return null;
        const selected = vendor.id === selectedVendorId;
        const icon = getVendorIcon(
          vendor.category,
          vendor.isOpen,
          vendor.mobility === "MOBILE",
          selected,
        );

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

      {demandCells
        .filter(
          (cell) =>
            !myDemandPins.some(
              (pin) =>
                Math.abs(pin.center.lat - cell.center.lat) < 1e-6 &&
                Math.abs(pin.center.lng - cell.center.lng) < 1e-6,
            ),
        )
        .map((cell) => {
          const maxCount = Math.max(1, ...demandCells.map((c) => c.count));
          const fillOpacity = 0.22 + 0.45 * (cell.count / maxCount);
          return (
            <Circle
              key={`demand-${cell.center.lat}-${cell.center.lng}`}
              center={[cell.center.lat, cell.center.lng]}
              radius={140}
              pathOptions={{
                color: "#DB2777",
                fillColor: "#FF9FD2",
                fillOpacity,
                weight: 2,
              }}
            >
              <Popup>
                <div className="space-y-0.5 text-xs text-ink">
                  <p className="font-extrabold">
                    Request Jajan
                    {cell.foods && cell.foods.length > 0
                      ? `: ${cell.foods.join(", ")}`
                      : ""}
                  </p>
                  <p className="text-muted">
                    {cell.count} request ({cell.users} pembeli)
                  </p>
                </div>
              </Popup>
            </Circle>
          );
        })}

      {myDemandPins.map((pin) => (
        <Circle
          key={`my-demand-${pin.id}`}
          center={[pin.center.lat, pin.center.lng]}
          radius={90}
          pathOptions={{
            color: "#DB2777",
            fillColor: "#FF9FD2",
            fillOpacity: 0.45,
            weight: 2,
            dashArray: "4 4",
          }}
        >
          <Popup>
            <div className="space-y-0.5 text-xs text-ink">
              <p className="font-extrabold">Request Jajan: {pin.foodQuery}</p>
              {pin.note && <p className="text-muted">{pin.note}</p>}
            </div>
          </Popup>
        </Circle>
      ))}

      {crowdPins.map((pin) => (
        <Marker
          key={`crowd-${pin.id}`}
          position={[pin.lat, pin.lng]}
          icon={CROWD_PIN_ICON}
          eventHandlers={{
            click: () => onSelectCrowdPin?.(pin),
          }}
        />
      ))}
    </MapContainer>
  );
});

export default MapViewInner;
