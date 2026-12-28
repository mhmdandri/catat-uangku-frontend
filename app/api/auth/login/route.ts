import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_MAX_AGE,
  BACKEND_BASE,
  extractRefreshTokenCookie,
  tokenCookieOptions,
} from "@/app/api/_lib/cookies";
import { validateCsrfOrigin } from "@/app/api/_lib/csrf";

export async function POST(req: NextRequest) {
  const csrfError = validateCsrfOrigin(req);
  if (csrfError) return csrfError;

  if (!BACKEND_BASE) {
    return NextResponse.json(
      { error: "Layanan sedang tidak tersedia. Silakan coba beberapa saat lagi." },
      { status: 500 }
    );
  }

  const body = await req.json();
  const clientIp =
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() ||
    "";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (clientIp) {
    headers["X-Forwarded-For"] = clientIp;
  }

  const res = await fetch(`${BACKEND_BASE}/auth/login`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    cache: "no-store",
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const errOut = NextResponse.json(
      {
        error: data?.error ?? "login gagal",
        ...(typeof data?.code === "string" ? { code: data.code } : {}),
      },
      { status: res.status }
    );
    const retryAfter = res.headers.get("retry-after");
    if (retryAfter) {
      errOut.headers.set("Retry-After", retryAfter);
    }
    return errOut;
  }

  const out = NextResponse.json({ ok: true });

  out.cookies.set(
    "access_token",
    data.access_token,
    tokenCookieOptions(ACCESS_MAX_AGE)
  );

  const refreshCookie = extractRefreshTokenCookie(res.headers);
  if (refreshCookie) {
    out.cookies.set(
      "refresh_token",
      refreshCookie.value,
      tokenCookieOptions(refreshCookie.maxAge)
    );
  }

  return out;
}
