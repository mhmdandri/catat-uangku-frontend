import "server-only";
import type { NextRequest } from "next/server";

/**
 * Mengambil IP client dari header yang disuntikkan reverse proxy terpercaya (Nginx Proxy Manager).
 * Mengutamakan X-Real-IP, lalu hop terakhir pada X-Forwarded-For agar tidak mudah dipalsukan client.
 */
export function extractClientIp(req: NextRequest): string {
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const last = forwarded.split(",").pop()?.trim();
    if (last) return last;
  }
  return "";
}
