import "server-only";
import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_MAX_AGE,
  BACKEND_BASE,
  clearCookieOptions,
  extractRefreshTokenCookie,
  tokenCookieOptions,
} from "@/app/api/_lib/cookies";
import { proxyJson } from "@/app/api/_lib/proxy";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!BACKEND_BASE) {
    return NextResponse.json(
      { error: "Layanan sedang tidak tersedia." },
      { status: 500 }
    );
  }

  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "ID lampiran tidak valid" },
      { status: 400 }
    );
  }

  const download = req.nextUrl.searchParams.get("download");
  const query = download ? `?download=${encodeURIComponent(download)}` : "";
  const targetUrl = `${BACKEND_BASE}/attachments/${encodeURIComponent(id)}${query}`;

  const accessToken = req.cookies.get("access_token")?.value;
  const refreshToken = req.cookies.get("refresh_token")?.value;

  const doFetch = (token?: string) =>
    fetch(targetUrl, {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      cache: "no-store",
    });

  let upstream: Response;
  try {
    upstream = await doFetch(accessToken);
  } catch {
    return NextResponse.json(
      { error: "Tidak dapat terhubung ke server." },
      { status: 502 }
    );
  }

  const cookiesToApply: Array<{
    name: string;
    value: string;
    options: ReturnType<typeof tokenCookieOptions>;
  }> = [];

  if (upstream.status === 401 && refreshToken) {
    try {
      const refreshRes = await fetch(`${BACKEND_BASE}/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: `refresh_token=${refreshToken}`,
        },
        cache: "no-store",
      });
      const refreshData = (await refreshRes.json().catch(() => ({}))) as {
        access_token?: string;
      };
      if (refreshRes.ok && refreshData.access_token) {
        cookiesToApply.push({
          name: "access_token",
          value: refreshData.access_token,
          options: tokenCookieOptions(ACCESS_MAX_AGE),
        });
        const rotated = extractRefreshTokenCookie(refreshRes.headers);
        if (rotated) {
          cookiesToApply.push({
            name: "refresh_token",
            value: rotated.value,
            options: tokenCookieOptions(rotated.maxAge),
          });
        }
        upstream = await doFetch(refreshData.access_token);
      } else {
        const out = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        out.cookies.set("access_token", "", clearCookieOptions());
        out.cookies.set("refresh_token", "", clearCookieOptions());
        return out;
      }
    } catch {
      return NextResponse.json(
        { error: "Tidak dapat terhubung ke server." },
        { status: 502 }
      );
    }
  }

  if (!upstream.ok) {
    const out = new NextResponse(null, { status: upstream.status });
    cookiesToApply.forEach((c) => out.cookies.set(c.name, c.value, c.options));
    return out;
  }

  const headers = new Headers();
  headers.set(
    "Content-Type",
    upstream.headers.get("content-type") || "application/octet-stream"
  );
  headers.set("Cache-Control", "private, no-store, max-age=0");
  headers.set("Pragma", "no-cache");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Content-Security-Policy", "default-src 'none'; sandbox");

  const disposition = upstream.headers.get("content-disposition");
  if (disposition) {
    headers.set("Content-Disposition", disposition);
  }
  const contentLength = upstream.headers.get("content-length");
  if (contentLength) {
    headers.set("Content-Length", contentLength);
  }

  const out = new NextResponse(upstream.body, {
    status: upstream.status,
    headers,
  });
  cookiesToApply.forEach((c) => out.cookies.set(c.name, c.value, c.options));
  return out;
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    return NextResponse.json(
      { error: "ID lampiran tidak valid" },
      { status: 400 }
    );
  }
  return proxyJson(req, {
    path: `/attachments/${encodeURIComponent(id)}`,
    method: "DELETE",
  });
}
