import { z } from "zod";

export const createDemandPinSchema = z
  .object({
    foodQuery: z
      .string()
      .trim()
      .min(2, "Kata kunci minimal 2 karakter.")
      .max(30, "Kata kunci maksimal 30 karakter."),
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
    note: z.string().trim().max(100, "Catatan maksimal 100 karakter.").optional(),
  })
  .strict();

export const demandHeatmapQuerySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lng: z.coerce.number().finite().min(-180).max(180),
  radiusM: z.coerce.number().finite().min(100).max(15000).default(3000),
  q: z.string().trim().max(30).optional(),
});

export type CreateDemandPinInput = z.infer<typeof createDemandPinSchema>;
export type DemandHeatmapQuery = z.infer<typeof demandHeatmapQuerySchema>;
