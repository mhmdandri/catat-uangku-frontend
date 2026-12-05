import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_MAX_AGE,
  BACKEND_BASE,
  tokenCookieOptions,
} from "@/app/api/_lib/cookies";
import { validateCsrfOrigin } from "@/app/api/_lib/csrf";

export async function POST(req: NextRequest) {
  const csrfError = validateCsrfOrigin(req);
  if (csrfError) return csrfError;

  if (!BACKEND_BASE) {
    return NextResponse.json(
      { error: "BACKEND_BASE belum diset" },
      { status: 500 }
    );
  }

  const body = await req.json();

  const res = await fetch(`${BACKEND_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    return NextResponse.json(
      { error: data?.error ?? "login gagal" },
      { status: res.status }
    );
  }

  const out = NextResponse.json({ ok: true });

  out.cookies.set(
    "access_token",
    data.access_token,
    tokenCookieOptions(ACCESS_MAX_AGE)
  );

  const setCookies =
    (
      res.headers as Headers & { getSetCookie?: () => string[] }
    ).getSetCookie?.() ??
    (res.headers.get("set-cookie")
      ? [res.headers.get("set-cookie") as string]
      : []);

  const refreshSetCookie = setCookies.find((c) =>
    c.toLowerCase().includes("refresh_token=")
  );

  if (refreshSetCookie) {
    const valueMatch = refreshSetCookie.match(/refresh_token=([^;]+)/);
    const maxAgeMatch = refreshSetCookie.match(/(?:^|;)\s*max-age=(\d+)/i);
    const rt = valueMatch?.[1];
    const maxAgeSeconds = maxAgeMatch ? Number(maxAgeMatch[1]) : 4 * 60 * 60;

    if (rt) {
      out.cookies.set("refresh_token", rt, tokenCookieOptions(maxAgeSeconds));
    }
  }

  return out;
}
