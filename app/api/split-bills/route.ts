import { proxyJson } from "@/app/api/_lib/proxy";
import type { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  const query = req.nextUrl.search;
  return proxyJson(req, { path: `/split-bills${query}` });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  return proxyJson(req, {
    path: "/split-bills",
    method: "POST",
    body: JSON.stringify(body),
  });
}
