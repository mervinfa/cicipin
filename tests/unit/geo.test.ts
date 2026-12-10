import { describe, expect, it } from "vitest";
import { haversineMeters } from "@/shared/lib/geo";

describe("haversineMeters", () => {
  it("U-GEO-01: titik sama menghasilkan 0 meter", () => {
    const point = { lat: -6.9932, lng: 110.4203 };
    expect(haversineMeters(point, point)).toBe(0);
  });

  it("U-GEO-02: selisih 1 derajat lintang sekitar 111195 meter (toleransi 100)", () => {
    const a = { lat: 0, lng: 110 };
    const b = { lat: 1, lng: 110 };
    const distance = haversineMeters(a, b);
    expect(Math.abs(distance - 111195)).toBeLessThanOrEqual(100);
  });
});

