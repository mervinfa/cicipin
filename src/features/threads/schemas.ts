import { z } from "zod";

const latSchema = z.coerce.number().finite().min(-90).max(90);
const lngSchema = z.coerce.number().finite().min(-180).max(180);

export const threadListQuerySchema = z.object({
  lat: latSchema,
  lng: lngSchema,
  radiusM: z.coerce.number().finite().min(100).max(10000).default(5000),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const createThreadSchema = z
  .object({
    content: z.string().trim().min(1, "Isi kabar wajib diisi.").max(500, "Maksimum 500 karakter."),
    imageUrl: z.string().url().optional(),
    vendorId: z.string().min(1).optional(),
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
  })
  .strict();

export const replyListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const createReplySchema = z
  .object({
    content: z.string().trim().min(1, "Balasan wajib diisi.").max(200, "Maksimum 200 karakter."),
  })
  .strict();

export type ThreadListQuery = z.infer<typeof threadListQuerySchema>;
export type CreateThreadInput = z.infer<typeof createThreadSchema>;
export type ReplyListQuery = z.infer<typeof replyListQuerySchema>;
export type CreateReplyInput = z.infer<typeof createReplySchema>;
