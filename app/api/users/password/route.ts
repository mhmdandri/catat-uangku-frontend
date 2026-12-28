import { NextResponse, type NextRequest } from "next/server";
import { clearCookieOptions } from "@/app/api/_lib/cookies";
import { proxyJson } from "@/app/api/_lib/proxy";

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const res = await proxyJson(req, {
    path: "/users/password",
    method: "PUT",
    body: JSON.stringify(body),
  });

  if (res.ok) {
    const out = new NextResponse(res.body, {
      status: res.status,
      headers: res.headers,
    });
    out.cookies.set("access_token", "", clearCookieOptions());
    out.cookies.set("refresh_token", "", clearCookieOptions());
    return out;
  }

  return res;
}
