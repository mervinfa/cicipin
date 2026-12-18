import { z } from "zod";

export const createReviewSchema = z
  .object({
    preOrderId: z.string().min(1, "ID pre-order wajib diisi."),
    rating: z.number().int().min(1, "Rating minimal 1.").max(5, "Rating maksimal 5."),
    content: z
      .string()
      .trim()
      .min(1, "Isi ulasan wajib diisi.")
      .max(300, "Ulasan maksimal 300 karakter."),
    imageUrl: z.string().url().optional(),
  })
  .strict();

export const updateReviewSchema = z
  .object({
    rating: z.number().int().min(1, "Rating minimal 1.").max(5, "Rating maksimal 5."),
    content: z
      .string()
      .trim()
      .min(1, "Isi ulasan wajib diisi.")
      .max(300, "Ulasan maksimal 300 karakter."),
    imageUrl: z.string().url().nullable().optional(),
  })
  .strict();

export const reviewListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;
export type ReviewListQuery = z.infer<typeof reviewListQuerySchema>;
