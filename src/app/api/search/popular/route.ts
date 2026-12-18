import { handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { getSessionUser } from "@/shared/lib/session";
import { isEffectivelyOpen } from "@/shared/lib/vendor-status";

export async function GET() {
  try {
    const now = new Date();
    const user = await getSessionUser();

    const userOrderCounts = user
      ? await prisma.preOrder.groupBy({
          by: ["vendorId"],
          where: { customerId: user.id },
          _count: { id: true },
          orderBy: { _count: { id: "desc" } },
          take: 6,
        })
      : [];

    const globalOrderCounts = await prisma.preOrder.groupBy({
      by: ["vendorId"],
      _count: { id: true },
      orderBy: { _count: { id: "desc" } },
      take: 6,
    });

    const userCountMap = new Map(
      userOrderCounts.map((row) => [row.vendorId, row._count.id]),
    );
    const globalCountMap = new Map(
      globalOrderCounts.map((row) => [row.vendorId, row._count.id]),
    );

    const priorityIds = Array.from(
      new Set([
        ...userOrderCounts.map((r) => r.vendorId),
        ...globalOrderCounts.map((r) => r.vendorId),
      ]),
    );

    const vendors = await prisma.vendor.findMany({
      where: priorityIds.length > 0 ? { id: { in: priorityIds } } : undefined,
      take: 6,
      select: {
        id: true,
        businessName: true,
        category: true,
        mobility: true,
        isOpen: true,
        shareExpiresAt: true,
        photoUrl: true,
        reviews: { select: { rating: true } },
      },
    });

    if (vendors.length < 6) {
      const existingIds = new Set(vendors.map((v) => v.id));
      const extra = await prisma.vendor.findMany({
        where: existingIds.size > 0 ? { id: { notIn: Array.from(existingIds) } } : undefined,
        orderBy: { createdAt: "desc" },
        take: 6 - vendors.length,
        select: {
          id: true,
          businessName: true,
          category: true,
          mobility: true,
          isOpen: true,
          shareExpiresAt: true,
          photoUrl: true,
          reviews: { select: { rating: true } },
        },
      });
      vendors.push(...extra);
    }

    const mapped = vendors
      .map((v) => {
        const userCount = userCountMap.get(v.id) ?? 0;
        const globalCount = globalCountMap.get(v.id) ?? 0;
        const reviewCount = v.reviews.length;
        const averageRating =
          reviewCount > 0
            ? Number(
                (
                  v.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
                ).toFixed(1),
              )
            : null;
        return {
          id: v.id,
          businessName: v.businessName,
          category: v.category,
          mobility: v.mobility,
          isOpen: isEffectivelyOpen(
            {
              mobility: v.mobility,
              isOpen: v.isOpen,
              shareExpiresAt: v.shareExpiresAt,
            },
            now,
          ),
          photoUrl: v.photoUrl,
          userOrderCount: userCount,
          totalOrderCount: globalCount,
          averageRating,
        };
      })
      .sort((a, b) => {
        if (b.userOrderCount !== a.userOrderCount) {
          return b.userOrderCount - a.userOrderCount;
        }
        return b.totalOrderCount - a.totalOrderCount;
      });

    return ok({ vendors: mapped });
  } catch (err) {
    return handleRouteError(err);
  }
}
