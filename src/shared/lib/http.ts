import { NextResponse, type NextRequest } from "next/server";
import type { ApiErrorCode } from "@/shared/contracts";

export class AppError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(
    {
      data,
      serverTime: new Date().toISOString(),
    },
    { status },
  );
}

export function fail(
  status: number,
  code: ApiErrorCode,
  message: string,
  details?: Record<string, unknown>,
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    { status },
  );
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip") ?? "unknown";
}

export function assertSameOrigin(req: NextRequest): void {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("host");
  if (!host) return;
  try {
    const originHost = new URL(origin).host;
    if (originHost !== host) {
      throw new AppError(403, "FORBIDDEN", "Permintaan lintas origin ditolak.");
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(403, "FORBIDDEN", "Origin tidak valid.");
  }
}

export function handleRouteError(err: unknown) {
  if (err instanceof AppError) {
    return fail(err.status, err.code, err.message, err.details);
  }
  return fail(500, "BAD_REQUEST", "Terjadi kesalahan pada server.");
}
