import { handleRouteError, ok } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { isEffectivelyOpen } from "@/shared/lib/vendor-status";

export async function GET() {
  try {
    const now = new Date();
    const vendors = await prisma.vendor.findMany({
      orderBy: { businessName: "asc" },
      take: 100,
      select: {
        id: true,
        businessName: true,
        mobility: true,
        isOpen: true,
        shareExpiresAt: true,
      },
    });

    return ok({
      items: vendors.map((v) => ({
        id: v.id,
        businessName: v.businessName,
        isOpen: isEffectivelyOpen(
          {
            mobility: v.mobility,
            isOpen: v.isOpen,
            shareExpiresAt: v.shareExpiresAt,
          },
          now,
        ),
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
