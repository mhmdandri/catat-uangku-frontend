import { NextRequest } from "next/server";
import { proxyJson } from "@/app/api/_lib/proxy";

export async function PUT(req: NextRequest) {
  return proxyJson(req, {
    path: "/notifications/read-all",
    method: "PUT",
  });
}
