import { z } from "zod";
import { foodCategorySchema, latLngSchema } from "@/features/auth/schemas";

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const updateVendorSchema = z
  .object({
    businessName: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(300).nullable().optional(),
    category: foodCategorySchema.optional(),
    photoUrl: z.string().url().nullable().optional(),
    addressNote: z.string().trim().max(150).nullable().optional(),
    baseLocation: latLngSchema.optional(),
  })
  .strict();

export const scheduleDaySchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    openTime: z.string().regex(timeRegex, "Format jam buka harus HH:mm."),
    closeTime: z.string().regex(timeRegex, "Format jam tutup harus HH:mm."),
  })
  .strict();

export const replaceScheduleSchema = z
  .object({
    days: z.array(scheduleDaySchema).max(7),
  })
  .strict()
  .superRefine((data, ctx) => {
    const seen = new Set<number>();
    for (const day of data.days) {
      if (seen.has(day.dayOfWeek)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["days"],
          message: "Hari tidak boleh duplikat.",
        });
        return;
      }
      seen.add(day.dayOfWeek);
    }
  });

export const startShareSchema = z
  .object({
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
    durationHours: z.union([z.literal(1), z.literal(2), z.literal(4)]),
    accuracyM: z.number().finite().nonnegative().optional(),
    note: z.string().trim().max(100).optional(),
  })
  .strict();

export const updateShareLocationSchema = z
  .object({
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
    accuracyM: z.number().finite().nonnegative().optional(),
    note: z.string().trim().max(100).optional(),
  })
  .strict();

export const updateStationaryStatusSchema = z
  .object({
    isOpen: z.boolean(),
  })
  .strict();

export type UpdateVendorInput = z.infer<typeof updateVendorSchema>;
export type ReplaceScheduleInput = z.infer<typeof replaceScheduleSchema>;
export type StartShareInput = z.infer<typeof startShareSchema>;
export type UpdateShareLocationInput = z.infer<typeof updateShareLocationSchema>;
export type UpdateStationaryStatusInput = z.infer<typeof updateStationaryStatusSchema>;
