import "server-only";
import type { PreOrderStatus, Prisma, Role } from "@prisma/client";
import { AppError } from "@/shared/lib/http";
import { prisma } from "@/shared/lib/prisma";

const TRANSITIONS: Record<
  PreOrderStatus,
  Partial<Record<PreOrderStatus, Role[]>>
> = {
  PENDING: {
    ACCEPTED: ["VENDOR"],
    DECLINED: ["VENDOR"],
    CANCELLED: ["CUSTOMER"],
  },
  ACCEPTED: {
    READY: ["VENDOR"],
    COMPLETED: ["CUSTOMER"],
    CANCELLED: ["CUSTOMER", "VENDOR"],
  },
  READY: {
    COMPLETED: ["VENDOR", "CUSTOMER"],
    CANCELLED: ["VENDOR"],
  },
  DECLINED: {},
  COMPLETED: {},
  CANCELLED: {},
  EXPIRED: {},
};

export function assertAllowedTransition(
  from: PreOrderStatus,
  to: PreOrderStatus,
  role: Role,
) {
  const allowedRoles = TRANSITIONS[from]?.[to];
  if (!allowedRoles || !allowedRoles.includes(role)) {
    throw new AppError(
      409,
      "ORDER_STATE_CONFLICT",
      "Transisi status pesanan tidak diizinkan.",
    );
  }
}

export async function transitionPreOrder(
  tx: Prisma.TransactionClient,
  args: {
    id: string;
    from: PreOrderStatus;
    to: PreOrderStatus;
    actorId: string;
    vendorId: string | null;
    role: Role;
    vendorNote?: string;
    now: Date;
  },
) {
  assertAllowedTransition(args.from, args.to, args.role);

  const ownershipWhere =
    args.role === "CUSTOMER"
      ? { customerId: args.actorId }
      : { vendorId: args.vendorId ?? "__none__" };

  const res = await tx.preOrder.updateMany({
    where: {
      id: args.id,
      status: args.from,
      ...ownershipWhere,
    },
    data: {
      status: args.to,
      respondedAt: args.now,
      ...(args.to === "COMPLETED" ? { completedAt: args.now } : {}),
      ...(args.vendorNote !== undefined ? { vendorNote: args.vendorNote } : {}),
    },
  });

  if (res.count !== 1) {
    throw new AppError(
      409,
      "ORDER_STATE_CONFLICT",
      "Status pesanan sudah berubah atau tidak ditemukan.",
    );
  }

  if (args.to === "COMPLETED") {
    await tx.preOrder.updateMany({
      where: { id: args.id, escrowStatus: "HELD" },
      data: { escrowStatus: "RELEASED", releasedAt: args.now },
    });
  } else if (args.to === "CANCELLED" || args.to === "DECLINED") {
    await tx.preOrder.updateMany({
      where: { id: args.id, escrowStatus: "HELD" },
      data: { escrowStatus: "REFUNDED" },
    });
  }
}

export async function expirePendingPreOrders(now = new Date()): Promise<number> {
  const res = await prisma.preOrder.updateMany({
    where: {
      status: "PENDING",
      expiresAt: { lte: now },
    },
    data: {
      status: "EXPIRED",
      updatedAt: now,
    },
  });
  return res.count;
}

export async function hasCompletedPreOrder(
  userId: string,
  vendorId: string,
): Promise<boolean> {
  const found = await prisma.preOrder.findFirst({
    where: {
      customerId: userId,
      vendorId,
      status: "COMPLETED",
    },
    select: { id: true },
  });
  return Boolean(found);
}
