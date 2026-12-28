import { proxyJson } from "@/app/api/_lib/proxy";
import type { NextRequest } from "next/server";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ shareId: string }> }
) {
  const { shareId } = await context.params;
  return proxyJson(req, {
    path: `/split-bills/shares/${encodeURIComponent(shareId)}/link`,
    method: "POST",
    body: JSON.stringify({}),
  });
}
