import { NextRequest } from "next/server";
import { proxyJson } from "@/app/api/_lib/proxy";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  const { id, memberId } = await params;
  return proxyJson(req, {
    path: `/groups/${id}/members/${memberId}`,
    method: "DELETE",
  });
}
