import "server-only";

export type UploadPurpose = "PROFILE" | "MENU" | "THREAD";

export function isValidOwnedImageUrl(url: string, userId: string): boolean {
  void url;
  void userId;
  // Stub Sprint 0: validasi bucket dan prefiks userId diimplementasikan oleh Mervin.
  return false;
}

