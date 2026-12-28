import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_BASE } from "@/app/api/_lib/cookies";

function getBackendOrigin(): string | null {
  if (!BACKEND_BASE) return null;
  try {
    return new URL(BACKEND_BASE).origin;
  } catch {
    return null;
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const backendOrigin = getBackendOrigin();
  if (!backendOrigin) {
    return NextResponse.json(
      { error: "Layanan sedang tidak tersedia." },
      { status: 500 }
    );
  }

  const { path } = await params;
  if (
    !Array.isArray(path) ||
    path.length !== 2 ||
    path[0] !== "avatars" ||
    path.some((segment) => !segment || segment === "." || segment === ".." || segment.includes("/") || segment.includes("\\"))
  ) {
    return NextResponse.json({ error: "Akses tidak diizinkan" }, { status: 403 });
  }

  const encodedPath = path.map((segment) => encodeURIComponent(segment)).join("/");

  try {
    const upstream = await fetch(`${backendOrigin}/uploads/${encodedPath}`, {
      method: "GET",
      cache: "no-store",
    });

    if (!upstream.ok) {
      return new NextResponse(null, { status: upstream.status });
    }

    const headers = new Headers();
    const contentType =
      upstream.headers.get("content-type") || "application/octet-stream";
    headers.set("Content-Type", contentType);
    headers.set("X-Content-Type-Options", "nosniff");

    const csp = upstream.headers.get("content-security-policy");
    if (csp) {
      headers.set("Content-Security-Policy", csp);
    }

    const contentLength = upstream.headers.get("content-length");
    if (contentLength) {
      headers.set("Content-Length", contentLength);
    }

    headers.set(
      "Cache-Control",
      upstream.headers.get("cache-control") || "public, max-age=86400"
    );

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengambil aset dari server." },
      { status: 502 }
    );
  }
}
