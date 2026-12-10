import { ok } from "@/shared/lib/http";

export async function GET() {
  return ok({ status: "healthy" });
}

