import { NextRequest } from "next/server";
import { proxyJson } from "@/app/api/_lib/proxy";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return proxyJson(req, {
    path: `/invitations/${id}`,
    method: "DELETE",
  });
}
