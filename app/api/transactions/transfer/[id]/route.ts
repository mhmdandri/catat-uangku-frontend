import { proxyJson } from "@/app/api/_lib/proxy";
import type { NextRequest } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return proxyJson(req, {
    path: `/transactions/transfer/${id}`,
    method: "GET",
  });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  return proxyJson(req, {
    path: `/transactions/transfer/${id}`,
    method: "PUT",
    body: JSON.stringify(body),
  });
}
