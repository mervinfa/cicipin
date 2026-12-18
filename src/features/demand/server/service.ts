import "server-only";
import { Prisma } from "@prisma/client";
import { boundingBox, cellCenter, toCell } from "@/shared/lib/geo";
import { AppError } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";
import { checkRateLimit } from "@/shared/lib/rate-limit";
import type { CreateDemandPinInput, DemandHeatmapQuery } from "../schemas";

const DEMAND_TTL_MS = 3 * 60 * 60 * 1000;
const MAX_ACTIVE_DEMAND_PINS = 3;

type RawDemandCell = {
  cellX: number;
  cellY: number;
  count: number;
  users: number;
  foods: string[] | null;
};

type RawTopQuery = {
  foodQuery: string;
  count: number;
};

export async function createDemandPin(
  userId: string,
  input: CreateDemandPinInput,
  now = new Date(),
) {
  const rate = await checkRateLimit(`demand:create:${userId}`, 10, 60 * 60 * 1000, now);
  if (!rate.allowed) {
    throw new AppError(429, "RATE_LIMITED", "Batas Request Jajan per jam tercapai.");
  }

  const activeCount = await prisma.demandPin.count({
    where: { userId, expiresAt: { gt: now } },
  });
  if (activeCount >= MAX_ACTIVE_DEMAND_PINS) {
    throw new AppError(
      409,
      "TOO_MANY_DEMAND_PINS",
      "Maksimum 3 Request Jajan aktif dalam waktu bersamaan.",
    );
  }

  const normalizedQuery = input.foodQuery.trim().toLowerCase();
  const cell = toCell({ lat: input.lat, lng: input.lng });
  const expiresAt = new Date(now.getTime() + DEMAND_TTL_MS);

  const created = await prisma.demandPin.create({
    data: {
      userId,
      foodQuery: normalizedQuery,
      cellX: cell.cellX,
      cellY: cell.cellY,
      note: input.note ?? null,
      expiresAt,
    },
    select: {
      id: true,
      foodQuery: true,
      note: true,
      cellX: true,
      cellY: true,
      expiresAt: true,
      createdAt: true,
    },
  });

  return {
    id: created.id,
    foodQuery: created.foodQuery,
    note: created.note,
    center: cellCenter({ cellX: created.cellX, cellY: created.cellY }),
    expiresAt: created.expiresAt.toISOString(),
    createdAt: created.createdAt.toISOString(),
  };
}

export async function listMyDemandPins(userId: string, now = new Date()) {
  const items = await prisma.demandPin.findMany({
    where: { userId, expiresAt: { gt: now } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      foodQuery: true,
      note: true,
      cellX: true,
      cellY: true,
      expiresAt: true,
      createdAt: true,
    },
  });

  return {
    items: items.map((item) => ({
      id: item.id,
      foodQuery: item.foodQuery,
      note: item.note,
      center: cellCenter({ cellX: item.cellX, cellY: item.cellY }),
      expiresAt: item.expiresAt.toISOString(),
      createdAt: item.createdAt.toISOString(),
    })),
  };
}

export async function deleteDemandPin(userId: string, pinId: string) {
  const result = await prisma.demandPin.deleteMany({
    where: { id: pinId, userId },
  });

  if (result.count === 0) {
    throw new AppError(404, "NOT_FOUND", "Request Jajan tidak ditemukan.");
  }
}

export async function getDemandHeatmap(
  query: DemandHeatmapQuery,
  now = new Date(),
) {
  const minUsers = 1;
  const box = boundingBox({ lat: query.lat, lng: query.lng }, query.radiusM);
  const minCell = toCell({ lat: box.minLat, lng: box.minLng });
  const maxCell = toCell({ lat: box.maxLat, lng: box.maxLng });
  const normalizedQ = query.q && query.q.length > 0 ? query.q.toLowerCase() : null;

  const qFilter = normalizedQ
    ? Prisma.sql`AND "foodQuery" LIKE '%' || ${normalizedQ} || '%'`
    : Prisma.empty;

  const cells = await prisma.$queryRaw<RawDemandCell[]>`
    SELECT "cellX", "cellY", COUNT(*)::int AS count, COUNT(DISTINCT "userId")::int AS users, ARRAY_AGG(DISTINCT "foodQuery") AS foods
    FROM "DemandPin"
    WHERE "expiresAt" > ${now}
      AND "cellX" BETWEEN ${minCell.cellX} AND ${maxCell.cellX}
      AND "cellY" BETWEEN ${minCell.cellY} AND ${maxCell.cellY}
      ${qFilter}
    GROUP BY "cellX", "cellY"
    HAVING COUNT(DISTINCT "userId") >= ${minUsers}
    ORDER BY count DESC
    LIMIT 150
  `;

  const topQueriesRows = await prisma.$queryRaw<RawTopQuery[]>`
    SELECT "foodQuery", COUNT(*)::int AS count
    FROM "DemandPin"
    WHERE "expiresAt" > ${now}
      AND "cellX" BETWEEN ${minCell.cellX} AND ${maxCell.cellX}
      AND "cellY" BETWEEN ${minCell.cellY} AND ${maxCell.cellY}
      ${qFilter}
    GROUP BY "foodQuery"
    ORDER BY count DESC
    LIMIT 5
  `;

  return {
    cells: cells.map((cell) => ({
      center: cellCenter({ cellX: cell.cellX, cellY: cell.cellY }),
      count: cell.count,
      users: cell.users,
      foods: (cell.foods ?? []).slice(0, 5),
    })),
    topQueries: topQueriesRows.map((row) => ({
      foodQuery: row.foodQuery,
      count: row.count,
    })),
    minUsers,
  };
}
