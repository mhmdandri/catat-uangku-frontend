import "server-only";
import type { ResponseCookie } from "next/dist/compiled/@edge-runtime/cookies";

export const BACKEND_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(
  /\/+$/,
  ""
);
export const USE_SECURE = process.env.NEXT_PUBLIC_USE_SECURE_COOKIE === "true";
export const COOKIE_DOMAIN = process.env.NEXT_PUBLIC_COOKIE_DOMAIN || undefined;

export const ACCESS_MAX_AGE = 15 * 60;

export type CookieOptions = Omit<ResponseCookie, "name" | "value">;

export const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: USE_SECURE ? "none" : "lax",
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
