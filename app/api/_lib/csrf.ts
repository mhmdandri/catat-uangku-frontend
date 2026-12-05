import { NextResponse, type NextRequest } from "next/server";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function firstHeaderValue(value: string | null): string | null {
  if (!value) return null;
  const first = value.split(",")[0]?.trim();
  return first || null;
}

function parseOrigin(raw: string | null | undefined): string | null {
  if (!raw || raw === "null") return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export function getAllowedOrigins(req: NextRequest | Request): Set<string> {
  const allowed = new Set<string>();

  const envOrigins = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
  ];
  for (const candidate of envOrigins) {
    const origin = parseOrigin(candidate);
    if (origin) allowed.add(origin);
  }

  const nextOrigin =
    "nextUrl" in req && req.nextUrl ? parseOrigin(req.nextUrl.origin) : null;
  if (nextOrigin) allowed.add(nextOrigin);

  const reqUrlOrigin = parseOrigin(req.url);
  if (reqUrlOrigin) allowed.add(reqUrlOrigin);

  const forwardedProto = firstHeaderValue(req.headers.get("x-forwarded-proto"));
  const fallbackProto =
    (nextOrigin ? new URL(nextOrigin).protocol.replace(":", "") : null) ??
    (process.env.NEXT_PUBLIC_USE_SECURE_COOKIE === "true" ? "https" : "http");
  const proto =
    forwardedProto === "http" || forwardedProto === "https"
      ? forwardedProto
      : fallbackProto;

  const forwardedHost = firstHeaderValue(req.headers.get("x-forwarded-host"));
  if (forwardedHost) {
    const origin = parseOrigin(`${proto}://${forwardedHost}`);
    if (origin) allowed.add(origin);
  }

  const host = firstHeaderValue(req.headers.get("host"));
  if (host) {
    const origin = parseOrigin(`${proto}://${host}`);
    if (origin) allowed.add(origin);
  }

  return allowed;
}

export function isValidCsrfOrigin(req: NextRequest | Request): {
  ok: boolean;
  reason?: string;
} {
  const method = (req.method || "GET").toUpperCase();
  if (SAFE_METHODS.has(method)) {
    return { ok: true };
  }

  const secFetchSite = req.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return { ok: false, reason: "CSRF validation failed: cross-site request" };
  }

  const allowedOrigins = getAllowedOrigins(req);
  const rawOrigin = req.headers.get("origin");
  if (rawOrigin !== null) {
    const parsedOrigin = parseOrigin(rawOrigin);
    if (!parsedOrigin || !allowedOrigins.has(parsedOrigin)) {
      return { ok: false, reason: "CSRF validation failed: invalid origin" };
    }
    return { ok: true };
  }

  const rawReferer = req.headers.get("referer");
  if (rawReferer !== null) {
    const parsedRefererOrigin = parseOrigin(rawReferer);
    if (!parsedRefererOrigin || !allowedOrigins.has(parsedRefererOrigin)) {
      return { ok: false, reason: "CSRF validation failed: invalid referer" };
    }
    return { ok: true };
  }

  return { ok: false, reason: "CSRF validation failed: missing origin" };
}

export function validateCsrfOrigin(
  req: NextRequest | Request
): NextResponse | null {
  const result = isValidCsrfOrigin(req);
  if (result.ok) return null;
  return NextResponse.json(
    { error: result.reason ?? "CSRF validation failed" },
    { status: 403 }
  );
}
