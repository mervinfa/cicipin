import "server-only";
import { boundingBox, haversineMeters } from "@/shared/lib/geo";
import { AppError } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { checkRateLimit } from "@/shared/lib/rate-limit";
import { isValidOwnedImageUrl } from "@/shared/lib/storage";
import { isEffectivelyOpen } from "@/shared/lib/vendor-status";
import type {
  CreateCrowdPinInput,
  MapCrowdPinsQuery,
  VoteCrowdPinInput,
} from "../schemas";

const CROWD_PIN_TTL_MS = 45 * 60 * 1000;
const HIDE_ABSENT_THRESHOLD = 3;

export async function createCrowdPin(
  reporterId: string,
  input: CreateCrowdPinInput,
  now = new Date(),
) {
  const rate = await checkRateLimit(`crowd-pins:create:${reporterId}`, 5, 60 * 60 * 1000, now);
  if (!rate.allowed) {
    throw new AppError(429, "RATE_LIMITED", "Maksimum 5 laporan warga per jam.");
  }

  if (input.vendorId) {
    const vendor = await prisma.vendor.findUnique({
      where: { id: input.vendorId },
      select: { id: true },
    });
    if (!vendor) {
      throw new AppError(404, "NOT_FOUND", "UMKM tidak ditemukan.");
    }
  }

  if (input.imageUrl && !isValidOwnedImageUrl(input.imageUrl, reporterId)) {
    throw new AppError(422, "VALIDATION_ERROR", "URL gambar tidak valid.");
  }

  const expiresAt = new Date(now.getTime() + CROWD_PIN_TTL_MS);

  const created = await prisma.crowdsourcedPin.create({
    data: {
      reporterId,
      vendorId: input.vendorId ?? null,
      label: input.label ?? null,
      note: input.note ?? null,
      imageUrl: input.imageUrl ?? null,
      lat: input.lat,
      lng: input.lng,
      expiresAt,
    },
    select: {
      id: true,
      vendorId: true,
      label: true,
      note: true,
      imageUrl: true,
      lat: true,
      lng: true,
      expiresAt: true,
      createdAt: true,
    },
  });

  return {
    ...created,
    verified: false as const,
    presentVotes: 0,
    absentVotes: 0,
    expiresAt: created.expiresAt.toISOString(),
    createdAt: created.createdAt.toISOString(),
  };
}

export async function voteCrowdPin(
  userId: string,
  pinId: string,
  input: VoteCrowdPinInput,
  now = new Date(),
) {
  const rate = await checkRateLimit(`crowd-pins:vote:${userId}`, 30, 60 * 60 * 1000, now);
  if (!rate.allowed) {
    throw new AppError(429, "RATE_LIMITED", "Terlalu banyak voting. Coba lagi nanti.");
  }

  return prisma.$transaction(async (tx) => {
    const pin = await tx.crowdsourcedPin.findFirst({
      where: {
        id: pinId,
        expiresAt: { gt: now },
        hiddenAt: null,
      },
      select: { id: true, reporterId: true },
    });

    if (!pin) {
      throw new AppError(404, "NOT_FOUND", "Laporan warga tidak ditemukan atau sudah kedaluwarsa.");
    }

    if (pin.reporterId === userId) {
      throw new AppError(403, "FORBIDDEN", "Pelapor tidak boleh memberi suara pada laporannya sendiri.");
    }

    await tx.crowdsourcedPinVote.upsert({
      where: { pinId_userId: { pinId, userId } },
      create: { pinId, userId, isPresent: input.isPresent },
      update: { isPresent: input.isPresent },
    });

    const [presentVotes, absentVotes] = await Promise.all([
      tx.crowdsourcedPinVote.count({ where: { pinId, isPresent: true } }),
      tx.crowdsourcedPinVote.count({ where: { pinId, isPresent: false } }),
    ]);

    const hidden = absentVotes >= HIDE_ABSENT_THRESHOLD;
    if (hidden) {
      await tx.crowdsourcedPin.update({
        where: { id: pinId },
        data: { hiddenAt: now },
      });
    }

    return {
      pinId,
      isPresent: input.isPresent,
      presentVotes,
      absentVotes,
      hidden,
    };
  });
}

export async function getActiveCrowdPins(
  query: MapCrowdPinsQuery,
  now = new Date(),
) {
  const box = boundingBox({ lat: query.lat, lng: query.lng }, query.radiusM);

  const pins = await prisma.crowdsourcedPin.findMany({
    where: {
      expiresAt: { gt: now },
      hiddenAt: null,
      lat: { gte: box.minLat, lte: box.maxLat },
      lng: { gte: box.minLng, lte: box.maxLng },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      vendor: {
        select: {
          id: true,
          businessName: true,
          mobility: true,
          isOpen: true,
          liveLat: true,
          liveLng: true,
          shareExpiresAt: true,
        },
      },
      votes: {
        select: { isPresent: true },
      },
    },
  });

  const items = pins
    .filter((pin) => {
      if (
        pin.vendor &&
        pin.vendor.mobility === "MOBILE" &&
        isEffectivelyOpen(pin.vendor, now) &&
        pin.vendor.liveLat !== null &&
        pin.vendor.liveLng !== null
      ) {
        return false;
      }
      const dist = haversineMeters(
        { lat: query.lat, lng: query.lng },
        { lat: pin.lat, lng: pin.lng },
      );
      return dist <= query.radiusM;
    })
    .map((pin) => {
      let presentVotes = 0;
      let absentVotes = 0;
      for (const vote of pin.votes) {
        if (vote.isPresent) presentVotes += 1;
        else absentVotes += 1;
      }

      return {
        id: pin.id,
        vendorId: pin.vendorId,
        vendorName: pin.vendor?.businessName ?? null,
        label: pin.label ?? pin.vendor?.businessName ?? "Laporan warga",
        note: pin.note,
        imageUrl: pin.imageUrl,
        lat: pin.lat,
        lng: pin.lng,
        presentVotes,
        absentVotes,
        verified: false as const,
        expiresAt: pin.expiresAt.toISOString(),
        createdAt: pin.createdAt.toISOString(),
      };
    });

  return { items };
}
