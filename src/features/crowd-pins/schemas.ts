import { z } from "zod";

export const createCrowdPinSchema = z
  .object({
    vendorId: z.string().min(1).optional(),
    label: z.string().trim().min(2, "Label minimal 2 karakter.").max(60, "Label maksimal 60 karakter.").optional(),
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
    note: z.string().trim().max(100, "Catatan maksimal 100 karakter.").optional(),
    imageUrl: z.string().url("URL gambar tidak valid.").optional(),
  })
  .strict()
  .refine((data) => Boolean(data.vendorId || data.label), {
    message: "Pilih UMKM atau isi label pedagang.",
  });

export const voteCrowdPinSchema = z
  .object({
    isPresent: z.boolean(),
  })
  .strict();

export const mapCrowdPinsQuerySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lng: z.coerce.number().finite().min(-180).max(180),
  radiusM: z.coerce.number().finite().min(100).max(10000).default(5000),
});

export type CreateCrowdPinInput = z.infer<typeof createCrowdPinSchema>;
export type VoteCrowdPinInput = z.infer<typeof voteCrowdPinSchema>;
export type MapCrowdPinsQuery = z.infer<typeof mapCrowdPinsQuerySchema>;
