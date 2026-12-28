import { proxyJson } from "@/app/api/_lib/proxy";
import type { NextRequest } from "next/server";

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ shareId: string }> }
) {
  const { shareId } = await context.params;
  const body = await req.json().catch(() => ({}));
  return proxyJson(req, {
    path: `/split-bills/shares/${encodeURIComponent(shareId)}/settle`,
    method: "PUT",
    body: JSON.stringify(body),
  });
}
