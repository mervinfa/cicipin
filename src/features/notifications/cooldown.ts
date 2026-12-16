export const NOTIFICATION_COOLDOWN_MS = 30 * 60 * 1000;

/**
 * Menentukan apakah notifikasi pengikut boleh dikirim berdasarkan jeda minimal 30 menit.
 */
export function shouldNotifyFollowers(
  lastNotifiedAt: Date | null,
  now: Date,
): boolean {
  if (!lastNotifiedAt) return true;
  return now.getTime() - lastNotifiedAt.getTime() >= NOTIFICATION_COOLDOWN_MS;
}
