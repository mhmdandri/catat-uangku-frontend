export function resolveAvatarUrl(avatar?: string | null): string | null {
  const trimmed = avatar?.trim().replace(/\\/g, "/");
  if (!trimmed) return null;

  if (trimmed.startsWith("/api/uploads/")) {
    return trimmed;
  }

  if (trimmed.startsWith("/uploads/") || trimmed.startsWith("uploads/")) {
    const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    return `/api${normalized}`;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      const apiBase = process.env.NEXT_PUBLIC_API_URL;
      const configuredOrigin = apiBase ? new URL(apiBase).origin : null;
      if (
        parsed.pathname.startsWith("/uploads/") &&
        (parsed.origin === configuredOrigin ||
          parsed.hostname === "catat-backend" ||
          parsed.hostname === "localhost" ||
          parsed.hostname === "127.0.0.1")
      ) {
        return `/api${parsed.pathname}`;
      }
    } catch {
      return trimmed;
    }
    return trimmed;
  }

  const apiBase =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

  try {
    const { origin } = new URL(apiBase);
    const path = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    return `${origin}${path}`;
  } catch {
    return trimmed;
  }
}
