export type LatLng = { lat: number; lng: number };

const R = 6_371_000;
const toRad = (deg: number) => (deg * Math.PI) / 180;

export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function boundingBox(c: LatLng, radiusM: number) {
  const dLat = (radiusM / R) * (180 / Math.PI);
  const dLng = dLat / Math.max(Math.cos(toRad(c.lat)), 0.01);
  return {
    minLat: c.lat - dLat,
    maxLat: c.lat + dLat,
    minLng: c.lng - dLng,
    maxLng: c.lng + dLng,
  };
}

export const CELL_STEP = 0.0025;

export const toCell = (p: LatLng) => ({
  cellX: Math.floor(p.lng / CELL_STEP),
  cellY: Math.floor(p.lat / CELL_STEP),
});

export const cellCenter = (c: { cellX: number; cellY: number }): LatLng => ({
  lat: (c.cellY + 0.5) * CELL_STEP,
  lng: (c.cellX + 0.5) * CELL_STEP,
});
