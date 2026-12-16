import "server-only";
import type { Role } from "@prisma/client";
import { auth } from "./auth";
import { AppError } from "./http";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  vendorId: string | null;
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  const user = session?.user as
    | {
        id?: string;
        name?: string | null;
        email?: string | null;
        role?: Role;
        vendorId?: string | null;
      }
    | undefined;

  if (!user?.id || !user.role || !user.email || !user.name) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    vendorId: user.vendorId ?? null,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new AppError(401, "UNAUTHENTICATED", "Silakan masuk terlebih dahulu.");
  }
  return user;
}

export async function requireRole(role: Role): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== role) {
    throw new AppError(403, "FORBIDDEN", "Anda tidak memiliki akses untuk aksi ini.");
  }
  return user;
}
