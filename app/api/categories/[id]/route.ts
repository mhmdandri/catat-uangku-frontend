import { proxyJson } from "@/app/api/_lib/proxy";
import type { NextRequest } from "next/server";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const query = req.nextUrl.search;
  return proxyJson(req, {
    path: `/categories/${id}${query}`,
    method: "DELETE",
  });
}
