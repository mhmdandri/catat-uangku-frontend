import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import {
  ACCESS_MAX_AGE,
  BACKEND_BASE,
  clearCookieOptions,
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

  const cookieStore = await cookies();
  const rtRaw = cookieStore.get("refresh_token")?.value;
  if (!rtRaw) {
    return NextResponse.json(
      { error: "refresh token tidak ada" },
      { status: 401 }
    );
  }
  const res = await fetch(`${BACKEND_BASE}/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `refresh_token=${rtRaw}`,
    },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const out = NextResponse.json(
      { error: data?.error ?? "refresh gagal" },
      { status: res.status }
    );
    out.cookies.set("access_token", "", clearCookieOptions());
    out.cookies.set("refresh_token", "", clearCookieOptions());
    return out;
  }

  const out = NextResponse.json({ ok: true });
  out.cookies.set(
    "access_token",
    data.access_token,
    tokenCookieOptions(ACCESS_MAX_AGE)
  );
  return out;
}
