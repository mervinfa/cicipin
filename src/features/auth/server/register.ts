import "server-only";
import bcrypt from "bcryptjs";
import { prisma } from "@/shared/lib/prisma";
import { AppError } from "@/shared/lib/http";
import type { RegisterInput } from "../schemas";

export async function registerUser(input: RegisterInput) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(409, "EMAIL_TAKEN", "Email sudah terdaftar.");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        name: input.name.trim(),
        email,
        passwordHash,
        role: input.role,
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (input.role === "VENDOR" && input.vendor) {
      const vendor = await tx.vendor.create({
        data: {
          userId: user.id,
          businessName: input.vendor.businessName.trim(),
          category: input.vendor.category,
          mobility: input.vendor.mobility,
          description: input.vendor.description?.trim() ?? null,
          addressNote: input.vendor.addressNote?.trim() ?? null,
          baseLat: input.vendor.baseLocation?.lat ?? null,
          baseLng: input.vendor.baseLocation?.lng ?? null,
        },
        select: { id: true },
      });

      return {
        id: user.id,
        role: user.role,
        vendorId: vendor.id,
      };
    }

    return {
      id: user.id,
      role: user.role,
      vendorId: null,
    };
  });
}
