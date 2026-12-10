import "server-only";
import { prisma } from "./prisma";

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = new Date(),
): Promise<{ allowed: boolean; remaining: number }> {
  const expiresAt = new Date(now.getTime() + windowMs);

  const existing = await prisma.rateLimitBucket.findUnique({ where: { key } });
  if (!existing || existing.expiresAt.getTime() <= now.getTime()) {
    await prisma.rateLimitBucket.upsert({
      where: { key },
      create: { key, count: 1, expiresAt },
      update: { count: 1, expiresAt },
    });
    return { allowed: true, remaining: Math.max(0, limit - 1) };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  const updated = await prisma.rateLimitBucket.update({
    where: { key },
    data: { count: { increment: 1 } },
  });

  return { allowed: true, remaining: Math.max(0, limit - updated.count) };
}

