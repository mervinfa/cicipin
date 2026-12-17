import { z } from "zod";

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2, "Kata kunci minimal 2 karakter.").max(50, "Kata kunci maksimal 50 karakter."),
  lat: z.coerce.number().finite().min(-90).max(90),
  lng: z.coerce.number().finite().min(-180).max(180),
  radiusM: z.coerce.number().int().min(100).max(50_000).default(5000),
  category: z
    .enum(["JAJANAN_RINGAN", "MAKANAN_BERAT", "MINUMAN", "KUE_ROTI", "LAINNYA"])
    .optional(),
  mobility: z.enum(["MOBILE", "STATIONARY"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type SearchQueryInput = z.infer<typeof searchQuerySchema>;
