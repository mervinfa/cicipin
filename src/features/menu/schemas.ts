import { z } from "zod";

export const stockStatusEnum = z.enum(["TERSEDIA", "MENIPIS", "HABIS"]);

export const createMenuItemSchema = z
  .object({
    name: z.string().trim().min(2, "Nama menu minimal 2 karakter.").max(80, "Nama menu maksimal 80 karakter."),
    price: z.number().int("Harga harus bilangan bulat.").min(0, "Harga tidak boleh negatif.").max(10_000_000, "Harga terlalu besar."),
    description: z.string().trim().max(300, "Deskripsi maksimal 300 karakter.").nullable().optional(),
    imageUrl: z.string().url("URL gambar tidak valid.").nullable().optional(),
    tags: z.array(z.string().trim().min(1).max(30)).max(10, "Maksimal 10 tag.").default([]),
    stockStatus: stockStatusEnum.default("TERSEDIA"),
  })
  .strict();

export const updateMenuItemSchema = createMenuItemSchema.partial().strict();

export const updateStockSchema = z
  .object({
    stockStatus: stockStatusEnum,
  })
  .strict();

export type CreateMenuItemInput = z.infer<typeof createMenuItemSchema>;
export type UpdateMenuItemInput = z.infer<typeof updateMenuItemSchema>;
export type UpdateStockInput = z.infer<typeof updateStockSchema>;
