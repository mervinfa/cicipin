import "server-only";
import { prisma } from "@/shared/lib/prisma";
import { AppError } from "@/shared/lib/http";
import type { StockStatus } from "@/shared/contracts";
import type { CreateMenuItemInput, UpdateMenuItemInput } from "../schemas";

function requireVendorId(vendorId: string | null): string {
  if (!vendorId) {
    throw new AppError(404, "NOT_FOUND", "Profil UMKM belum dibuat.");
  }
  return vendorId;
}

export async function listMyMenuItems(rawVendorId: string | null) {
  const vendorId = requireVendorId(rawVendorId);
  return prisma.menuItem.findMany({
    where: { vendorId },
    orderBy: [{ createdAt: "desc" }],
  });
}

export async function createMenuItem(rawVendorId: string | null, input: CreateMenuItemInput) {
  const vendorId = requireVendorId(rawVendorId);
  return prisma.menuItem.create({
    data: {
      vendorId,
      name: input.name,
      price: input.price,
      description: input.description ?? null,
      imageUrl: input.imageUrl ?? null,
      tags: input.tags,
      stockStatus: input.stockStatus,
    },
  });
}

export async function updateMenuItem(
  rawVendorId: string | null,
  id: string,
  input: UpdateMenuItemInput,
) {
  const vendorId = requireVendorId(rawVendorId);
  const existing = await prisma.menuItem.findFirst({
    where: { id, vendorId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Menu tidak ditemukan.");
  }

  return prisma.menuItem.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      ...(input.tags !== undefined ? { tags: input.tags } : {}),
      ...(input.stockStatus !== undefined ? { stockStatus: input.stockStatus } : {}),
    },
  });
}

export async function updateMenuItemStock(
  rawVendorId: string | null,
  id: string,
  stockStatus: StockStatus,
) {
  const vendorId = requireVendorId(rawVendorId);
  const existing = await prisma.menuItem.findFirst({
    where: { id, vendorId },
    select: { id: true },
  });
  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Menu tidak ditemukan.");
  }

  return prisma.menuItem.update({
    where: { id },
    data: { stockStatus },
  });
}

export async function deleteMenuItem(rawVendorId: string | null, id: string) {
  const vendorId = requireVendorId(rawVendorId);
  const deleted = await prisma.menuItem.deleteMany({
    where: { id, vendorId },
  });
  if (deleted.count === 0) {
    throw new AppError(404, "NOT_FOUND", "Menu tidak ditemukan.");
  }
}
