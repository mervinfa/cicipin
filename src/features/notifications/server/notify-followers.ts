import "server-only";
import type { NotificationType } from "@prisma/client";

export async function notifyFollowers(
  vendorId: string,
  type: NotificationType,
): Promise<void> {
  void vendorId;
  void type;
  // Stub Sprint 0: akan diimplementasikan oleh Adi dengan jeda minimal 30 menit.
}

