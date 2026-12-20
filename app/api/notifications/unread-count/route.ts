import { NextRequest } from "next/server";
import { proxyJson } from "@/app/api/_lib/proxy";

export async function GET(req: NextRequest) {
  return proxyJson(req, { path: "/notifications/unread-count" });
}
