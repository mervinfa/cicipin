import { describe, expect, it } from "vitest";
import { cellCenter, haversineMeters, toCell } from "@/shared/lib/geo";

describe("grid cell privacy", () => {
  it("U-GEO-03: toCell dan cellCenter konsisten, pusat sel dalam 200 meter dari titik asal", () => {
    const samples = [
      { lat: -6.9932, lng: 110.4203 },
      { lat: -6.2, lng: 106.816666 },
      { lat: -7.7956, lng: 110.3695 },
    ];

    for (const origin of samples) {
      const cell = toCell(origin);
      const center = cellCenter(cell);
      const distance = haversineMeters(origin, center);
      expect(distance).toBeLessThanOrEqual(200);
      expect(toCell(center)).toEqual(cell);
    }
  });
});
