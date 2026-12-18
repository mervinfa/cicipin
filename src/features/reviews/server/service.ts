import "server-only";
import { AppError } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { checkRateLimit } from "@/shared/lib/rate-limit";
import { isValidOwnedImageUrl } from "@/shared/lib/storage";
import type {
  CreateReviewInput,
  ReviewListQuery,
  UpdateReviewInput,
} from "../schemas";

export async function createVerifiedReview(
  userId: string,
  input: CreateReviewInput,
  now = new Date(),
) {
  const rate = await checkRateLimit(`reviews:create:${userId}`, 10, 60 * 60 * 1000, now);
  if (!rate.allowed) {
    throw new AppError(429, "RATE_LIMITED", "Batas pengiriman ulasan tercapai.");
  }

  if (input.imageUrl && !isValidOwnedImageUrl(input.imageUrl, userId)) {
    throw new AppError(422, "VALIDATION_ERROR", "URL gambar tidak valid.");
  }

  const preOrder = await prisma.preOrder.findFirst({
    where: { id: input.preOrderId, customerId: userId },
    select: {
      id: true,
      vendorId: true,
      status: true,
      review: { select: { id: true } },
    },
  });

  if (!preOrder) {
    throw new AppError(404, "NOT_FOUND", "Pre-order tidak ditemukan.");
  }

  if (preOrder.status !== "COMPLETED") {
    throw new AppError(
      403,
      "FORBIDDEN",
      "Ulasan hanya dapat dikirim setelah pre-order selesai.",
    );
  }

  if (preOrder.review) {
    throw new AppError(409, "REVIEW_EXISTS", "Pre-order ini sudah memiliki ulasan.");
  }

  const created = await prisma.verifiedReview.create({
    data: {
      vendorId: preOrder.vendorId,
      userId,
      preOrderId: preOrder.id,
      rating: input.rating,
      content: input.content,
      imageUrl: input.imageUrl ?? null,
    },
    select: {
      id: true,
      vendorId: true,
      preOrderId: true,
      rating: true,
      content: true,
      imageUrl: true,
      createdAt: true,
    },
  });

  return {
    ...created,
    verified: true as const,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function updateVerifiedReview(
  userId: string,
  reviewId: string,
  input: UpdateReviewInput,
) {
  if (input.imageUrl && !isValidOwnedImageUrl(input.imageUrl, userId)) {
    throw new AppError(422, "VALIDATION_ERROR", "URL gambar tidak valid.");
  }

  const existing = await prisma.verifiedReview.findFirst({
    where: { id: reviewId, userId },
    select: { id: true, imageUrl: true },
  });

  if (!existing) {
    throw new AppError(404, "NOT_FOUND", "Ulasan tidak ditemukan.");
  }

  const updated = await prisma.verifiedReview.update({
    where: { id: existing.id },
    data: {
      rating: input.rating,
      content: input.content,
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
    },
    select: {
      id: true,
      vendorId: true,
      preOrderId: true,
      rating: true,
      content: true,
      imageUrl: true,
      createdAt: true,
    },
  });

  return {
    ...updated,
    verified: true as const,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function listVendorReviews(vendorId: string, query: ReviewListQuery) {
  const skip = (query.page - 1) * query.pageSize;

  const [items, total, aggregate] = await Promise.all([
    prisma.verifiedReview.findMany({
      where: { vendorId },
      orderBy: { createdAt: "desc" },
      skip,
      take: query.pageSize,
      include: {
        user: { select: { name: true } },
      },
    }),
    prisma.verifiedReview.count({ where: { vendorId } }),
    prisma.verifiedReview.aggregate({
      where: { vendorId },
      _avg: { rating: true },
    }),
  ]);

  return {
    items: items.map((review) => ({
      id: review.id,
      rating: review.rating,
      content: review.content,
      imageUrl: review.imageUrl,
      authorName: review.user.name,
      verified: true as const,
      createdAt: review.createdAt.toISOString(),
    })),
    averageRating: aggregate._avg.rating
      ? Number(aggregate._avg.rating.toFixed(1))
      : null,
    page: query.page,
    pageSize: query.pageSize,
    total,
  };
}
