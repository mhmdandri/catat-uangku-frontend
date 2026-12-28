import { proxyJson } from "@/app/api/_lib/proxy";
import type { NextRequest } from "next/server";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  return proxyJson(req, {
    path: `/public/split-bills/pay/${encodeURIComponent(token)}`,
    auth: false,
  });
}
