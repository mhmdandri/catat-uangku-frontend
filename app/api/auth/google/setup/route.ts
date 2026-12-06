import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { BACKEND_BASE, clearCookieOptions } from "@/app/api/_lib/cookies";

export async function GET() {
  if (!BACKEND_BASE) {
    return NextResponse.json(
      { error: "BACKEND_BASE belum diset" },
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

  let res: Response;
  try {
    res = await fetch(`${BACKEND_BASE}/auth/google/setup`, {
      method: "GET",
      headers: {
        Cookie: `oauth_setup_token=${setupToken}`,
      },
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghubungi server backend" },
      { status: 502 }
    );
  }

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const out = NextResponse.json(data, { status: res.status });

  if (res.status === 401 || res.status === 409) {
    out.cookies.set("oauth_setup_token", "", clearCookieOptions());
  }

  return out;
}
