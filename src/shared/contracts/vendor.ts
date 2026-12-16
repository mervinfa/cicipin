export type FoodCategory =
  | "JAJANAN_RINGAN"
  | "MAKANAN_BERAT"
  | "MINUMAN"
  | "KUE_ROTI"
  | "LAINNYA";

export type MobilityType = "MOBILE" | "STATIONARY";

export type StockStatus = "TERSEDIA" | "MENIPIS" | "HABIS";

export type VendorSummary = {
  id: string;
  businessName: string;
  category: FoodCategory;
  mobility: MobilityType;
  isOpen: boolean; // status efektif
  photoUrl: string | null;
  location: { lat: number; lng: number } | null;
  distanceM: number | null;
  shareExpiresAt: string | null;
};
