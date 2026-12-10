import { describe, expect, it } from "vitest";
import { isEffectivelyOpen } from "@/shared/lib/vendor-status";

describe("isEffectivelyOpen", () => {
  it("U-EXP-01: shareExpiresAt = now dianggap tutup", () => {
    const now = new Date("2026-12-10T10:00:00Z");
    expect(
      isEffectivelyOpen(
        { mobility: "MOBILE", isOpen: true, shareExpiresAt: now },
        now,
      ),
    ).toBe(false);
  });

  it("U-EXP-02: STATIONARY buka tanpa shareExpiresAt dianggap buka", () => {
    const now = new Date("2026-12-10T10:00:00Z");
    expect(
      isEffectivelyOpen(
        { mobility: "STATIONARY", isOpen: true, shareExpiresAt: null },
        now,
      ),
    ).toBe(true);
  });
});

