import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { validateCsrfOrigin } from "@/app/api/_lib/csrf";

const DASHBOARD_ROUTE = "/dashboard";
const LOGIN_ROUTE = "/auth";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    const csrfError = validateCsrfOrigin(request);
    if (csrfError) return csrfError;
    return NextResponse.next();
  }
  const refreshToken = request.cookies.get("refresh_token")?.value;
  const setupToken = request.cookies.get("oauth_setup_token")?.value;
  if (!refreshToken && pathname.startsWith(DASHBOARD_ROUTE)) {
    const loginUrl = new URL(LOGIN_ROUTE, request.url);
    loginUrl.searchParams.set("redirect", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }
  if (
    refreshToken &&
    pathname.startsWith(LOGIN_ROUTE) &&
    !pathname.startsWith("/auth/reset-password") &&
    !pathname.startsWith("/auth/verify-email") &&
    !pathname.startsWith("/auth/callback") &&
    !(pathname.startsWith("/auth/complete-profile") && Boolean(setupToken))
  ) {
    return NextResponse.redirect(new URL(DASHBOARD_ROUTE, request.url));
  }
  return NextResponse.next();
}
export const config = {
  matcher: ["/dashboard/:path*", "/auth/:path*", "/api/:path*"],
};
