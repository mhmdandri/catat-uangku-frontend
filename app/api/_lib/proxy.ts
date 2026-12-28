import "server-only";
import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_MAX_AGE,
  BACKEND_BASE,
  clearCookieOptions,
  type CookieOptions,
  extractRefreshTokenCookie,
  tokenCookieOptions,
} from "@/app/api/_lib/cookies";
import { validateCsrfOrigin } from "@/app/api/_lib/csrf";
import { extractClientIp } from "@/app/api/_lib/client-ip";

type CookieMutation = {
  name: string;
  value: string;
  options: CookieOptions;
};

type ProxyOptions = {
  path: string;
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: BodyInit | null;
  headers?: HeadersInit;
  auth?: boolean;
  contentType?: string | null;
  forwardSetCookies?: boolean;
};

const getCookieFromHeader = (cookieHeader: string, name: string) => {
  const pattern = new RegExp(`(?:^|;\\s*)${name}=([^;]+)`);
  const match = cookieHeader.match(pattern);
  return match?.[1] ?? null;
};

const getCookieValue = (req: NextRequest, cookieHeader: string, name: string) =>
  req.cookies.get(name)?.value ?? getCookieFromHeader(cookieHeader, name);

const clearTokenCookie = (name: string): CookieMutation => ({
  name,
  value: "",
  options: clearCookieOptions(),
});

const getSetCookieHeaders = (headers: Headers) => {
  const h = headers as Headers & { getSetCookie?: () => string[] };
  const cookies = h.getSetCookie?.();
  if (cookies?.length) return cookies;
  const raw = headers.get("set-cookie");
  return raw ? [raw] : [];
};

async function refreshTokens(
  req: NextRequest,
  cookieHeader: string
): Promise<{
  ok: boolean;
  accessToken?: string;
  cookies: CookieMutation[];
}> {
  const refreshToken = getCookieValue(req, cookieHeader, "refresh_token");
  if (!refreshToken) {
    return {
      ok: false,
      cookies: [
        clearTokenCookie("access_token"),
        clearTokenCookie("refresh_token"),
      ],
    };
  }

  const refreshHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    Cookie: `refresh_token=${refreshToken}`,
  };
  const clientIp = extractClientIp(req);
  if (clientIp) {
    refreshHeaders["X-Forwarded-For"] = clientIp;
  }

  const res = await fetch(`${BACKEND_BASE}/auth/refresh`, {
    method: "POST",
    headers: refreshHeaders,
    cache: "no-store",
  });

  const data = (await res.json().catch(() => ({}))) as {
    access_token?: string;
  };

  if (!res.ok || !data?.access_token) {
    return {
      ok: false,
      cookies:
        res.status === 401
          ? [
              clearTokenCookie("access_token"),
              clearTokenCookie("refresh_token"),
            ]
          : [],
    };
  }
  const cookiesToSet: CookieMutation[] = [
    {
      name: "access_token",
      value: data.access_token,
      options: tokenCookieOptions(ACCESS_MAX_AGE),
    },
  ];

  // [M02] Simpan refresh_token baru hasil rotasi dari backend
  const rotatedRefresh = extractRefreshTokenCookie(res.headers);
  if (rotatedRefresh) {
    cookiesToSet.push({
      name: "refresh_token",
      value: rotatedRefresh.value,
      options: tokenCookieOptions(rotatedRefresh.maxAge),
    });
  }

  return { ok: true, accessToken: data.access_token, cookies: cookiesToSet };
}

export async function proxyJson(req: NextRequest, opts: ProxyOptions) {
  const csrfError = validateCsrfOrigin(req);
  if (csrfError) return csrfError;

  const {
    path,
    method = req.method as ProxyOptions["method"],
    body,
    headers: headerInit,
    auth = true,
    contentType,
    forwardSetCookies = false,
  } = opts;

  if (!BACKEND_BASE) {
    return NextResponse.json(
      { error: "Layanan sedang tidak tersedia. Silakan coba beberapa saat lagi." },
      { status: 500 }
    );
  }

  const headers = new Headers(headerInit);
  const clientIp = extractClientIp(req);
  if (clientIp && !headers.has("X-Forwarded-For")) {
    headers.set("X-Forwarded-For", clientIp);
  }
  const shouldSetContentType =
    contentType !== null &&
    body !== undefined &&
    !(body instanceof FormData) &&
    !headers.has("Content-Type");

  if (shouldSetContentType) {
    headers.set("Content-Type", contentType ?? "application/json");
  } else if (typeof contentType === "string") {
    headers.set("Content-Type", contentType);
  }

  const cookieHeader = req.headers.get("cookie") ?? "";
  const accessToken = auth
    ? getCookieValue(req, cookieHeader, "access_token")
    : null;

  const doFetch = async (token?: string | null) => {
    const h = new Headers(headers);
    if (auth && token) h.set("Authorization", `Bearer ${token}`);
    return fetch(`${BACKEND_BASE}${path}`, {
      method,
      headers: h,
      body: body ?? null,
      cache: "no-store",
    });
  };

  let backendRes: Response;
  try {
    backendRes = await doFetch(accessToken);
  } catch {
    return NextResponse.json(
      { error: "Tidak dapat terhubung ke server. Silakan coba beberapa saat lagi." },
      { status: 502 }
    );
  }
  const cookieMutations: CookieMutation[] = [];

  if (auth && backendRes.status === 401) {
    const refreshed = await refreshTokens(req, cookieHeader);
    cookieMutations.push(...refreshed.cookies);
    if (refreshed.ok && refreshed.accessToken) {
      backendRes = await doFetch(refreshed.accessToken);
    } else if (!backendRes.ok) {
      const out = NextResponse.json(
        { error: "Unauthorized" },
        { status: backendRes.status }
      );
      cookieMutations.forEach((c) =>
        out.cookies.set(c.name, c.value, c.options)
      );
      return out;
    }
  }

  if (backendRes.status === 204) {
    const out = new NextResponse(null, { status: backendRes.status });
    cookieMutations.forEach((c) => out.cookies.set(c.name, c.value, c.options));
    if (forwardSetCookies) {
      getSetCookieHeaders(backendRes.headers).forEach((c) =>
        out.headers.append("set-cookie", c)
      );
    }
    return out;
  }

  const text = await backendRes.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      data = text;
    }
  }

  const out = NextResponse.json(data, { status: backendRes.status });
  const retryAfter = backendRes.headers.get("retry-after");
  if (retryAfter) {
    out.headers.set("Retry-After", retryAfter);
  }
  cookieMutations.forEach((c) => out.cookies.set(c.name, c.value, c.options));
  if (forwardSetCookies) {
    getSetCookieHeaders(backendRes.headers).forEach((c) =>
      out.headers.append("set-cookie", c)
    );
  }

  return out;
}
