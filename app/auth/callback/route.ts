import { NextResponse, type NextRequest } from "next/server";
import { clearCookieOptions } from "@/app/api/_lib/cookies";

const redirectWithError = (origin: string, message: string) => {
  const target = new URL("/auth", origin);
  target.searchParams.set("sign", "login");
  target.searchParams.set("error", message);
  return NextResponse.redirect(target);
};

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const err = url.searchParams.get("error");
  if (err) return redirectWithError(url.origin, err);

  const mode = url.searchParams.get("mode");
  if (mode === "setup") {
    const out = NextResponse.redirect(
      new URL("/auth/complete-profile", url.origin)
    );
    out.cookies.set("access_token", "", clearCookieOptions());
    out.cookies.set("refresh_token", "", clearCookieOptions());
    return out;
  }

  const out = NextResponse.redirect(new URL("/dashboard", url.origin));
  out.cookies.set("oauth_setup_token", "", clearCookieOptions());
  return out;
}
