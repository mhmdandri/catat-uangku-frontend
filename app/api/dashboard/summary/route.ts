import { proxyJson } from "@/app/api/_lib/proxy";
import type { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const query = req.nextUrl.search;
  return proxyJson(req, { path: `/dashboard/summary${query}` });
}
