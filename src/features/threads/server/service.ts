import "server-only";
import { notify } from "@/features/notifications/server";
import { boundingBox, cellCenter, haversineMeters, toCell } from "@/shared/lib/geo";
import { AppError } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { checkRateLimit } from "@/shared/lib/rate-limit";
import type { SessionUser } from "@/shared/lib/session";
import { isValidOwnedImageUrl } from "@/shared/lib/storage";
import { isEffectivelyOpen } from "@/shared/lib/vendor-status";
import type {
  CreateReplyInput,
  CreateThreadInput,
  ReplyListQuery,
  ThreadListQuery,
} from "../schemas";

const THREAD_WINDOW_MS = 72 * 60 * 60 * 1000;

export async function listThreads(
  query: ThreadListQuery,
  viewerId: string | null,
  now = new Date(),
) {
  const since = new Date(now.getTime() - THREAD_WINDOW_MS);
  const box = boundingBox({ lat: query.lat, lng: query.lng }, query.radiusM);
  const minCell = toCell({ lat: box.minLat, lng: box.minLng });
  const maxCell = toCell({ lat: box.maxLat, lng: box.maxLng });

  const candidates = await prisma.communityThread.findMany({
    where: {
      createdAt: { gte: since },
      cellX: { gte: minCell.cellX, lte: maxCell.cellX },
      cellY: { gte: minCell.cellY, lte: maxCell.cellY },
    },
    take: 300,
    orderBy: { createdAt: "desc" },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          vendor: {
            select: {
              id: true,
              businessName: true,
              mobility: true,
              isOpen: true,
              baseLat: true,
              baseLng: true,
              liveLat: true,
              liveLng: true,
              shareExpiresAt: true,
            },
          },
        },
      },
      vendor: {
        select: {
          id: true,
          businessName: true,
          mobility: true,
          isOpen: true,
          baseLat: true,
          baseLng: true,
          liveLat: true,
          liveLng: true,
          shareExpiresAt: true,
        },
      },
      _count: {
        select: { likes: true, replies: true },
      },
      ...(viewerId
        ? {
            likes: {
              where: { userId: viewerId },
              select: { userId: true },
            },
          }
        : {}),
    },
  });

  const withinRadius = candidates
    .map((thread) => {
      const center = cellCenter({ cellX: thread.cellX, cellY: thread.cellY });
      const distanceM = Math.round(
        haversineMeters({ lat: query.lat, lng: query.lng }, center),
      );
      return { thread, distanceM };
    })
    .filter((entry) => entry.distanceM <= query.radiusM);

  withinRadius.sort((a, b) => {
    const timeDiff = b.thread.createdAt.getTime() - a.thread.createdAt.getTime();
    if (timeDiff !== 0) return timeDiff;
    return a.distanceM - b.distanceM;
  });

  const total = withinRadius.length;
  const start = (query.page - 1) * query.pageSize;
  const paged = withinRadius.slice(start, start + query.pageSize);

  const vendorIds = Array.from(
    new Set(
      paged
        .map(({ thread }) => (thread.vendor ?? thread.author.vendor)?.id)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const ratingStats = new Map<string, { avgRating: number | null; reviewCount: number }>();
  if (vendorIds.length > 0) {
    const grouped = await prisma.verifiedReview.groupBy({
      by: ["vendorId"],
      where: { vendorId: { in: vendorIds } },
      _avg: { rating: true },
      _count: { id: true },
    });
    for (const row of grouped) {
      ratingStats.set(row.vendorId, {
        avgRating:
          row._avg.rating !== null ? Math.round(row._avg.rating * 10) / 10 : null,
        reviewCount: row._count.id,
      });
    }
  }

  return {
    items: paged.map(({ thread, distanceM }) => {
      const resolvedVendor = thread.vendor ?? thread.author.vendor;
      let vendorInfo: {
        id: string;
        businessName: string;
        location: { lat: number; lng: number } | null;
        avgRating: number | null;
        reviewCount: number;
      } | null = null;

      if (resolvedVendor) {
        const open = isEffectivelyOpen(resolvedVendor, now);
        const location =
          resolvedVendor.mobility === "MOBILE"
            ? open && resolvedVendor.liveLat !== null && resolvedVendor.liveLng !== null
              ? { lat: resolvedVendor.liveLat, lng: resolvedVendor.liveLng }
              : null
            : resolvedVendor.baseLat !== null && resolvedVendor.baseLng !== null
              ? { lat: resolvedVendor.baseLat, lng: resolvedVendor.baseLng }
              : null;

        const stats = ratingStats.get(resolvedVendor.id);
        vendorInfo = {
          id: resolvedVendor.id,
          businessName: resolvedVendor.businessName,
          location,
          avgRating: stats?.avgRating ?? null,
          reviewCount: stats?.reviewCount ?? 0,
        };
      }

      const viewerLikes = "likes" in thread && Array.isArray(thread.likes) ? thread.likes : [];

      return {
        id: thread.id,
        content: thread.content,
        imageUrl: thread.imageUrl,
        distanceM,
        createdAt: thread.createdAt.toISOString(),
        authorName: thread.author.name,
        isOwner: viewerId === thread.author.id,
        vendor: vendorInfo,
        likesCount: thread._count.likes,
        repliesCount: thread._count.replies,
        viewerLiked: viewerLikes.length > 0,
      };
    }),
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}

export async function createThread(
  user: SessionUser,
  input: CreateThreadInput,
  now = new Date(),
) {
  const rate = await checkRateLimit(`threads:create:${user.id}`, 5, 60 * 60 * 1000, now);
  if (!rate.allowed) {
    throw new AppError(429, "RATE_LIMITED", "Batas posting komunitas tercapai. Coba lagi nanti.");
  }

  if (input.imageUrl && !isValidOwnedImageUrl(input.imageUrl, user.id)) {
    throw new AppError(422, "VALIDATION_ERROR", "URL gambar tidak valid.");
  }

  if (input.vendorId) {
    if (user.role === "VENDOR" && input.vendorId !== user.vendorId) {
      throw new AppError(403, "FORBIDDEN", "Vendor hanya dapat menautkan lapaknya sendiri.");
    }
    const vendor = await prisma.vendor.findUnique({
      where: { id: input.vendorId },
      select: { id: true },
    });
    if (!vendor) {
      throw new AppError(404, "NOT_FOUND", "UMKM yang ditautkan tidak ditemukan.");
    }
  }

  const cell = toCell({ lat: input.lat, lng: input.lng });

  const resolvedVendorId =
    input.vendorId ?? (user.role === "VENDOR" ? user.vendorId : null);

  const thread = await prisma.communityThread.create({
    data: {
      authorId: user.id,
      vendorId: resolvedVendorId,
      content: input.content,
      imageUrl: input.imageUrl ?? null,
      cellX: cell.cellX,
      cellY: cell.cellY,
    },
    select: {
      id: true,
      content: true,
      imageUrl: true,
      vendorId: true,
      createdAt: true,
    },
  });

  return {
    ...thread,
    createdAt: thread.createdAt.toISOString(),
  };
}

export async function deleteThread(userId: string, threadId: string) {
  const result = await prisma.communityThread.deleteMany({
    where: { id: threadId, authorId: userId },
  });

  if (result.count === 0) {
    throw new AppError(404, "NOT_FOUND", "Postingan tidak ditemukan.");
  }
}

export async function likeThread(userId: string, threadId: string) {
  const thread = await prisma.communityThread.findUnique({
    where: { id: threadId },
    select: { id: true },
  });
  if (!thread) {
    throw new AppError(404, "NOT_FOUND", "Postingan tidak ditemukan.");
  }

  await prisma.threadLike.upsert({
    where: { threadId_userId: { threadId, userId } },
    create: { threadId, userId },
    update: {},
  });

  return { threadId, liked: true };
}

export async function unlikeThread(userId: string, threadId: string) {
  await prisma.threadLike.deleteMany({
    where: { threadId, userId },
  });

  return { threadId, liked: false };
}

export async function listThreadReplies(threadId: string, query: ReplyListQuery) {
  const thread = await prisma.communityThread.findUnique({
    where: { id: threadId },
    select: { id: true },
  });
  if (!thread) {
    throw new AppError(404, "NOT_FOUND", "Postingan tidak ditemukan.");
  }

  const skip = (query.page - 1) * query.pageSize;

  const [items, total] = await Promise.all([
    prisma.threadReply.findMany({
      where: { threadId },
      orderBy: { createdAt: "asc" },
      skip,
      take: query.pageSize,
      include: {
        user: { select: { name: true } },
      },
    }),
    prisma.threadReply.count({ where: { threadId } }),
  ]);

  return {
    items: items.map((reply) => ({
      id: reply.id,
      content: reply.content,
      authorName: reply.user.name,
      createdAt: reply.createdAt.toISOString(),
    })),
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}

export async function createThreadReply(
  user: SessionUser,
  threadId: string,
  input: CreateReplyInput,
  now = new Date(),
) {
  const rate = await checkRateLimit(`threads:reply:${user.id}`, 20, 60 * 1000, now);
  if (!rate.allowed) {
    throw new AppError(429, "RATE_LIMITED", "Terlalu banyak balasan. Tunggu sebentar.");
  }

  const thread = await prisma.communityThread.findUnique({
    where: { id: threadId },
    select: { id: true, authorId: true },
  });
  if (!thread) {
    throw new AppError(404, "NOT_FOUND", "Postingan tidak ditemukan.");
  }

  const reply = await prisma.threadReply.create({
    data: {
      threadId,
      userId: user.id,
      content: input.content,
    },
    select: {
      id: true,
      content: true,
      createdAt: true,
    },
  });

  if (thread.authorId !== user.id) {
    await notify([thread.authorId], {
      type: "THREAD_REPLY",
      title: "Balasan baru di komunitas",
      body: `${user.name}: ${input.content.slice(0, 80)}`,
      refId: thread.id,
    });
  }

  return {
    ...reply,
    authorName: user.name,
    createdAt: reply.createdAt.toISOString(),
  };
}
