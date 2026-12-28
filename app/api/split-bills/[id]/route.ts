import { proxyJson } from "@/app/api/_lib/proxy";
import type { NextRequest } from "next/server";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyJson(req, { path: `/split-bills/${encodeURIComponent(id)}` });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return proxyJson(req, {
    path: `/split-bills/${encodeURIComponent(id)}`,
    method: "DELETE",
  });
}
