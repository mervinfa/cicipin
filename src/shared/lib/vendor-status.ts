export function isEffectivelyOpen(
  v: { mobility: "MOBILE" | "STATIONARY"; isOpen: boolean; shareExpiresAt: Date | null },
  now: Date,
): boolean {
  if (!v.isOpen) return false;
  if (v.mobility === "STATIONARY") return true;
  return v.shareExpiresAt !== null && v.shareExpiresAt.getTime() > now.getTime();
}

