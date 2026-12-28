import { proxyJson } from "@/app/api/_lib/proxy";
import type { NextRequest } from "next/server";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const body = await req.json();
  return proxyJson(req, {
    path: `/public/split-bills/pay/${encodeURIComponent(token)}/confirm`,
    method: "POST",
    body: JSON.stringify(body),
    auth: false,
  });
}
