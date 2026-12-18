"use client";

import { useQuery } from "@tanstack/react-query";
import type { FoodCategory, MobilityType } from "@/shared/contracts";

export type MeProfile = {
  id: string;
  name: string;
  email: string;
  birthDate: string | null;
  gender: "LAKI_LAKI" | "PEREMPUAN" | null;
  photoUrl: string | null;
  role: "CUSTOMER" | "VENDOR" | "ADMIN";
  vendorId: string | null;
  vendor: {
    id: string;
    businessName: string;
    category: FoodCategory;
    mobility: MobilityType;
    description: string | null;
    photoUrl: string | null;
    addressNote: string | null;
    baseLat: number | null;
    baseLng: number | null;
  } | null;
};

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const res = await fetch("/api/me");
      if (res.status === 401) return null;
      if (!res.ok) {
        throw new Error("Gagal memuat profil.");
      }
      const json = (await res.json()) as { data: MeProfile };
      return json.data;
    },
    retry: false,
  });
}
