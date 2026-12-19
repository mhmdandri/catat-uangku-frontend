import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import {
  ACCESS_MAX_AGE,
  BACKEND_BASE,
  clearCookieOptions,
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

  const cookieStore = await cookies();
  const setupToken = cookieStore.get("oauth_setup_token")?.value;
  if (!setupToken) {
    return NextResponse.json(
      {
        error:
          "Sesi pendaftaran Google tidak ditemukan atau telah kedaluwarsa",
      },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => ({}));

  let res: Response;
  try {
    res = await fetch(`${BACKEND_BASE}/auth/google/complete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `oauth_setup_token=${setupToken}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { error: "Tidak dapat terhubung ke server. Silakan coba beberapa saat lagi." },
      { status: 502 }
    );
  }

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
    error?: string;
  };

  if (!res.ok || !data?.access_token) {
    const out = NextResponse.json(
      { error: data?.error ?? "Gagal menyelesaikan pendaftaran Google" },
      { status: res.ok ? 502 : res.status }
    );
    if (res.status === 401 || res.status === 409) {
      out.cookies.set("oauth_setup_token", "", clearCookieOptions());
    }
    return out;
  }

  const out = NextResponse.json({ ok: true });
  out.cookies.set("oauth_setup_token", "", clearCookieOptions());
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
