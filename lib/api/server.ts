import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import type { TransferRequest, TransferResponse } from "@/lib/types/transfer";

const APP_URL = (
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "http://localhost:3000"
).replace(/\/+$/, "");

const APP_ORIGIN = (() => {
  try {
    return new URL(APP_URL).origin;
  } catch {
    return undefined;
  }
})();

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

export class ServerApiError extends Error {
  status: number;
  data?: unknown;
  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function parseError(res: Response) {
  let data: unknown = undefined;
  try {
    data = await res.json();
  } catch {}
  const msg =
    (data as { error?: string; message?: string })?.error ||
    (data as { error?: string; message?: string })?.message ||
    res.statusText ||
    "Error";
  throw new ServerApiError(res.status, String(msg), data);
}

async function buildCookieHeader() {
  const cookieStore = await cookies();
  return cookieStore
    .getAll()
    .map((c) => {
      const raw = c.value;
      let val = raw;
      try {
        val = decodeURIComponent(raw);
      } catch {
        val = raw;
      }
      return `${c.name}=${val}`;
    })
    .join("; ");
}

async function resolveBaseUrl(): Promise<string> {
  // Di production selalu pakai NEXT_PUBLIC_APP_URL agar tidak terpengaruh
  // header Host dari request. Di development, ikuti origin request yang
  // sedang dipakai supaya dev server HTTPS (--experimental-https) atau akses
  // lewat IP LAN tetap tersambung ke protokol yang benar.
  if (process.env.NODE_ENV !== "development") return APP_URL;

  const requestHeaders = await headers();
  const host = (
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host")
  )
    ?.split(",")[0]
    ?.trim();
  if (!host) return APP_URL;

  const forwardedProto = requestHeaders
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const fallbackProto = APP_ORIGIN
    ? new URL(APP_ORIGIN).protocol.replace(":", "")
    : "http";
  const protocol =
    forwardedProto === "https" || forwardedProto === "http"
      ? forwardedProto
      : fallbackProto;
  return `${protocol}://${host}`;
}

async function doFetch(method: HttpMethod, path: string, body?: unknown) {
  const cookieHeader = await buildCookieHeader();
  const targetPath = path.startsWith("/api/")
    ? path
    : `/api${path.startsWith("/") ? path : `/${path}`}`;
  const baseUrl = await resolveBaseUrl();
  const origin = new URL(baseUrl).origin;

  return fetch(`${baseUrl}${targetPath}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Origin: origin,
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
}

async function serverRequest<T>(
  method: HttpMethod,
  path: string,
  body?: unknown
) {
  const res = await doFetch(method, path, body);

  if (res.status === 401) {
    redirect("/auth");
  }

  if (!res.ok) await parseError(res);
  if (res.status === 204) return undefined as unknown as T;
  return (await res.json()) as T;
}

export const serverGet = <T>(path: string) => serverRequest<T>("GET", path);
export const serverPost = <T, B = unknown>(path: string, body?: B) =>
  serverRequest<T>("POST", path, body);
export const serverPut = <T, B = unknown>(path: string, body?: B) =>
  serverRequest<T>("PUT", path, body);
export const serverDel = <T>(path: string) => serverRequest<T>("DELETE", path);
export const serverTransfer = (data: TransferRequest) =>
  serverPost<TransferResponse, TransferRequest>("/transactions/transfer", data);
export const transfer = serverTransfer;
