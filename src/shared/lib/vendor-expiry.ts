import "server-only";
import { prisma } from "./prisma";

export async function expireStaleShares(now = new Date()): Promise<number> {
  const result = await prisma.vendor.updateMany({
    where: {
      mobility: "MOBILE",
      OR: [
        {
          isOpen: true,
          shareExpiresAt: { lte: now },
        },
        {
          isOpen: true,
          shareExpiresAt: null,
        },
      ],
    },
    data: {
      isOpen: false,
      liveLat: null,
      liveLng: null,
      liveNote: null,
      shareExpiresAt: null,
    },
  });

  return result.count;
}
