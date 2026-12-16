import { z } from "zod";
import { foodCategorySchema } from "@/features/auth/schemas";

export const mapQuerySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lng: z.coerce.number().finite().min(-180).max(180),
  radiusM: z.coerce.number().finite().min(100).max(10000).default(5000),
  category: foodCategorySchema.optional(),
  openOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
});

export type MapQueryInput = z.infer<typeof mapQuerySchema>;
