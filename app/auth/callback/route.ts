import { NextResponse, type NextRequest } from "next/server";
import { clearCookieOptions } from "@/app/api/_lib/cookies";

const getPublicOrigin = (req: NextRequest): string => {
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = req.headers.get("host")?.split(",")[0]?.trim();
  const proto =
    req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    req.nextUrl.protocol.replace(":", "") ||
    "https";

  const targetHost = forwardedHost || host;
  if (targetHost && !targetHost.startsWith("0.0.0.0")) {
    return `${proto}://${targetHost}`;
  }
  return req.nextUrl.origin;
};

const redirectWithError = (origin: string, message: string) => {
  const target = new URL("/auth", origin);
  target.searchParams.set("sign", "login");
  target.searchParams.set("error", message);
  return NextResponse.redirect(target);
};

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const origin = getPublicOrigin(req);
  const err = url.searchParams.get("error");
  if (err) {
    const normalized = err.toLowerCase();
    const safeCode =
      normalized.includes("cancel") || normalized.includes("access_denied")
        ? "access_denied"
        : "oauth_failed";
    return redirectWithError(origin, safeCode);
  }

  const mode = url.searchParams.get("mode");
  if (mode === "setup") {
    const out = NextResponse.redirect(
      new URL("/auth/complete-profile", origin)
    );
    out.cookies.set("access_token", "", clearCookieOptions());
    out.cookies.set("refresh_token", "", clearCookieOptions());
    return out;
  }

  const out = NextResponse.redirect(new URL("/dashboard", origin));
  out.cookies.set("oauth_setup_token", "", clearCookieOptions());
  return out;
}
