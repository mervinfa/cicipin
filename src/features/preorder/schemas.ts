import { z } from "zod";

export const createPreOrderSchema = z
  .object({
    vendorId: z.string().min(1),
    items: z
      .array(
        z
          .object({
            menuItemId: z.string().min(1),
            quantity: z.number().int().min(1).max(10),
          })
          .strict(),
      )
      .min(1, "Pilih minimal 1 menu.")
      .max(10, "Maksimal 10 item berbeda."),
    note: z.string().trim().max(200).optional(),
  })
  .strict();

export const updatePreOrderStatusSchema = z
  .object({
    status: z.enum(["ACCEPTED", "DECLINED", "READY", "COMPLETED", "CANCELLED"]),
    vendorNote: z.string().trim().max(200).optional(),
  })
  .strict();

export type CreatePreOrderInput = z.infer<typeof createPreOrderSchema>;
export type UpdatePreOrderStatusInput = z.infer<typeof updatePreOrderStatusSchema>;
