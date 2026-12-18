import { z } from "zod";

export const foodCategorySchema = z.enum([
  "JAJANAN_RINGAN",
  "MAKANAN_BERAT",
  "MINUMAN",
  "KUE_ROTI",
  "LAINNYA",
]);

export const mobilityTypeSchema = z.enum(["MOBILE", "STATIONARY"]);

export const latLngSchema = z
  .object({
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.string().trim().email("Format email tidak valid."),
    password: z.string().min(1, "Kata sandi wajib diisi."),
  })
  .strict();

export const registerVendorSchema = z
  .object({
    businessName: z.string().trim().min(2, "Nama usaha minimal 2 karakter.").max(80),
    category: foodCategorySchema,
    mobility: mobilityTypeSchema,
    description: z.string().trim().max(300).optional(),
    baseLocation: latLngSchema.optional(),
    addressNote: z.string().trim().max(150).optional(),
  })
  .strict();

export const strongPasswordSchema = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter.")
  .max(100, "Kata sandi maksimal 100 karakter.")
  .regex(/[A-Za-z]/, "Kata sandi wajib mengandung huruf.")
  .regex(/\d/, "Kata sandi wajib mengandung angka.")
  .regex(/[^A-Za-z0-9]/, "Kata sandi wajib mengandung simbol.");

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80),
    email: z.string().trim().email("Format email tidak valid."),
    password: strongPasswordSchema,
    role: z.enum(["CUSTOMER", "VENDOR"]),
    vendor: registerVendorSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.role === "CUSTOMER" && data.vendor) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["vendor"],
        message: "Data usaha hanya untuk peran pedagang.",
      });
    }
    if (data.role === "VENDOR" && !data.vendor) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["vendor"],
        message: "Data usaha wajib diisi untuk pedagang.",
      });
    }
    if (data.role === "VENDOR" && data.vendor) {
      if (data.vendor.mobility === "STATIONARY" && !data.vendor.baseLocation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["vendor", "baseLocation"],
          message: "Lokasi tetap wajib diisi untuk pedagang menetap.",
        });
      }
      if (data.vendor.mobility === "MOBILE" && data.vendor.baseLocation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["vendor", "baseLocation"],
          message: "Pedagang keliling tidak memakai lokasi tetap.",
        });
      }
    }
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
