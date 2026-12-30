import { proxyJson } from "@/app/api/_lib/proxy";
import type { NextRequest } from "next/server";

export async function GET(req: NextRequest) {
  return proxyJson(req, {
    path: "/assistant/suggestions",
    method: "GET",
  });
}
