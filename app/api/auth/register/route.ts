import { proxyJson } from "@/app/api/_lib/proxy";
import type { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  // Teruskan IP asli user (dari Nginx Proxy Manager) untuk remoteip Turnstile.
  const clientIp =
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
    "";
  return proxyJson(req, {
    path: "/auth/register",
    method: "POST",
    body: JSON.stringify(body),
    auth: false,
    headers: clientIp ? { "X-Forwarded-For": clientIp } : undefined,
  });
}
