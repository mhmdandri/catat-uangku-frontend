import { NextRequest } from "next/server";
import { proxyJson } from "@/app/api/_lib/proxy";

export async function GET(req: NextRequest) {
  const query = req.nextUrl.search;
  return proxyJson(req, { path: `/invitations/preview${query}` });
}
