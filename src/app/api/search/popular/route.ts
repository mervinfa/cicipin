import { handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";

export async function GET() {
  try {
    const ordered = await prisma.preOrderItem.groupBy({
      by: ["nameSnapshot"],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 8,
    });

    const items: { name: string; orderCount: number }[] = ordered.map((row) => ({
      name: row.nameSnapshot,
      orderCount: row._sum.quantity ?? 0,
    }));

    if (items.length < 8) {
      const existingLower = new Set(items.map((i) => i.name.toLowerCase()));
      const menus = await prisma.menuItem.findMany({
        where: { stockStatus: { not: "HABIS" } },
        orderBy: { createdAt: "desc" },
        take: 16,
        select: { name: true },
      });

      for (const m of menus) {
        if (items.length >= 8) break;
        const lower = m.name.toLowerCase();
        if (!existingLower.has(lower)) {
          existingLower.add(lower);
          items.push({ name: m.name, orderCount: 0 });
        }
      }
    }

    return ok({ items });
  } catch (err) {
    return handleRouteError(err);
  }
}
