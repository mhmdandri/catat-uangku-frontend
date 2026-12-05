import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import {
  BACKEND_BASE,
  clearCookieOptions,
} from "@/app/api/_lib/cookies";
import { validateCsrfOrigin } from "@/app/api/_lib/csrf";

export async function POST(req: NextRequest) {
  const csrfError = validateCsrfOrigin(req);
  if (csrfError) return csrfError;

  const cookieStore = await cookies();
  const rt = cookieStore.get("refresh_token")?.value;

  if (rt && BACKEND_BASE) {
    await fetch(`${BACKEND_BASE}/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `refresh_token=${rt}`,
      },
      cache: "no-store",
    }).catch(() => null);
  }

  const out = NextResponse.json({ ok: true });

  out.cookies.set("access_token", "", clearCookieOptions());
  out.cookies.set("refresh_token", "", clearCookieOptions());

  return out;
}
