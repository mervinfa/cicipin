import type { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import {
  assertSameOrigin,
  fail,
  handleRouteError,
  ok,
} from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { requireUser } from "@/shared/lib/session";

const updateMeSchema = z
  .object({
    name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80).optional(),
    email: z.string().trim().email("Email tidak valid.").max(120).optional(),
    birthDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal lahir tidak valid.")
      .nullable()
      .optional(),
    gender: z.enum(["LAKI_LAKI", "PEREMPUAN"]).nullable().optional(),
    photoUrl: z.string().url("URL foto tidak valid.").max(500).nullable().optional(),
    currentPassword: z.string().min(6).max(100).optional(),
    newPassword: z
      .string()
      .min(8, "Password baru minimal 8 karakter.")
      .max(100)
      .regex(/[A-Za-z]/, "Password baru wajib mengandung huruf.")
      .regex(/\d/, "Password baru wajib mengandung angka.")
      .regex(/[^A-Za-z0-9]/, "Password baru wajib mengandung simbol.")
      .optional(),
  })
  .strict();

export async function GET() {
  try {
    const sessionUser = await requireUser();
    const profile = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        name: true,
        email: true,
        birthDate: true,
        gender: true,
        photoUrl: true,
        role: true,
        vendor: {
          select: {
            id: true,
            businessName: true,
            category: true,
            mobility: true,
            description: true,
            photoUrl: true,
            addressNote: true,
            baseLat: true,
            baseLng: true,
          },
        },
      },
    });

    if (!profile) {
      return fail(404, "NOT_FOUND", "Pengguna tidak ditemukan.");
    }

    return ok({
      id: profile.id,
      name: profile.name,
      email: profile.email,
      birthDate: profile.birthDate ? profile.birthDate.toISOString().slice(0, 10) : null,
      gender: profile.gender === "LAKI_LAKI" || profile.gender === "PEREMPUAN" ? profile.gender : null,
      photoUrl: profile.photoUrl,
      role: profile.role,
      vendorId: profile.vendor?.id ?? null,
      vendor: profile.vendor,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const sessionUser = await requireUser();

    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return fail(400, "BAD_REQUEST", "Body JSON tidak valid.");
    }

    const parsed = updateMeSchema.safeParse(body);
    if (!parsed.success) {
      return fail(422, "VALIDATION_ERROR", "Data profil tidak valid.", {
        issues: parsed.error.flatten(),
      });
    }

    const data: {
      name?: string;
      email?: string;
      birthDate?: Date | null;
      gender?: string | null;
      photoUrl?: string | null;
      passwordHash?: string;
    } = {};

    if (parsed.data.name !== undefined) {
      data.name = parsed.data.name.trim();
    }

    if (parsed.data.email !== undefined) {
      const normalizedEmail = parsed.data.email.trim().toLowerCase();
      const existing = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (existing && existing.id !== sessionUser.id) {
        return fail(409, "EMAIL_TAKEN", "Email sudah digunakan akun lain.");
      }
      data.email = normalizedEmail;
    }

    if (parsed.data.birthDate !== undefined) {
      data.birthDate = parsed.data.birthDate ? new Date(`${parsed.data.birthDate}T00:00:00.000Z`) : null;
    }

    if (parsed.data.gender !== undefined) {
      data.gender = parsed.data.gender;
    }

    if (parsed.data.photoUrl !== undefined) {
      data.photoUrl = parsed.data.photoUrl;
    }

    if (parsed.data.newPassword) {
      if (!parsed.data.currentPassword) {
        return fail(422, "VALIDATION_ERROR", "Masukkan password saat ini untuk mengubah password.");
      }
      const userRecord = await prisma.user.findUnique({
        where: { id: sessionUser.id },
        select: { passwordHash: true },
      });
      if (!userRecord || !(await bcrypt.compare(parsed.data.currentPassword, userRecord.passwordHash))) {
        return fail(422, "VALIDATION_ERROR", "Password saat ini tidak sesuai.");
      }
      data.passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    }

    const updated = await prisma.user.update({
      where: { id: sessionUser.id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        birthDate: true,
        gender: true,
        photoUrl: true,
        role: true,
      },
    });

    return ok({
      ...updated,
      birthDate: updated.birthDate ? updated.birthDate.toISOString().slice(0, 10) : null,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
