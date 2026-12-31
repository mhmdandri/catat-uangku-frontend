import "server-only";
import type { ResponseCookie } from "next/dist/compiled/@edge-runtime/cookies";

export const BACKEND_BASE = (process.env.NEXT_PUBLIC_API_URL || "")
  .trim()
  .replace(/\/+$/, "");
export const USE_SECURE = process.env.NEXT_PUBLIC_USE_SECURE_COOKIE === "true";
export const COOKIE_DOMAIN =
  process.env.NEXT_PUBLIC_COOKIE_DOMAIN?.trim() || undefined;

export const ACCESS_MAX_AGE = 15 * 60;

export type CookieOptions = Omit<ResponseCookie, "name" | "value">;

export const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: USE_SECURE,
  path: "/",
  ...(COOKIE_DOMAIN ? { domain: COOKIE_DOMAIN } : {}),
};

export const tokenCookieOptions = (maxAge: number): CookieOptions => ({
  ...baseCookieOptions,
  maxAge,
});

export const clearCookieOptions = (): CookieOptions => ({
  ...baseCookieOptions,
  maxAge: 0,
});

export function extractRefreshTokenCookie(
  headers: Headers
): { value: string; maxAge: number } | null {
  const h = headers as Headers & { getSetCookie?: () => string[] };
  const setCookies =
    h.getSetCookie?.() ??
    (headers.get("set-cookie") ? [headers.get("set-cookie") as string] : []);

  const refreshSetCookie = setCookies.find((c) =>
    c.toLowerCase().includes("refresh_token=")
  );
  if (!refreshSetCookie) return null;

  const valueMatch = refreshSetCookie.match(/refresh_token=([^;]+)/);
  const value = valueMatch?.[1];
  if (!value) return null;

  const maxAgeMatch = refreshSetCookie.match(/(?:^|;)\s*max-age=(\d+)/i);
  const maxAge = maxAgeMatch ? Number(maxAgeMatch[1]) : 4 * 60 * 60;
  return { value, maxAge };
}
