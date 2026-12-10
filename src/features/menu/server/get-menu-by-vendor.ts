import "server-only";
import { prisma } from "@/shared/lib/prisma";

export async function getMenuByVendor(vendorId: string) {
  return prisma.menuItem.findMany({
    where: { vendorId },
    orderBy: { createdAt: "asc" },
  });
}

