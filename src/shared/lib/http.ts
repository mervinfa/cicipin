import { NextResponse } from "next/server";
import type { ApiErrorCode } from "@/shared/contracts";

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

