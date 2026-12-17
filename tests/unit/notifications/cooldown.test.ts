import { describe, expect, it } from "vitest";
import { NOTIFICATION_COOLDOWN_MS, shouldNotifyFollowers } from "@/features/notifications/cooldown";

describe("notification cooldown", () => {
  it("U-NTF-01: jeda 30 menit mencegah notifikasi ganda", () => {
    const base = new Date("2026-12-17T08:00:00Z");

    expect(shouldNotifyFollowers(null, base)).toBe(true);

    const before30Min = new Date(base.getTime() + NOTIFICATION_COOLDOWN_MS - 1);
    expect(shouldNotifyFollowers(base, before30Min)).toBe(false);

    const exact30Min = new Date(base.getTime() + NOTIFICATION_COOLDOWN_MS);
    expect(shouldNotifyFollowers(base, exact30Min)).toBe(true);
  });
});
