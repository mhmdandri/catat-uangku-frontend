import type { NextConfig } from "next";
import type { RemotePattern } from "next/dist/shared/lib/image-config";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const remotePatterns: RemotePattern[] = [
  {
    protocol: "https",
    hostname: "images.unsplash.com",
  },
];

if (apiUrl) {
  try {
    const url = new URL(apiUrl);
    const protocol =
      url.protocol === "http:" ? "http" : url.protocol === "https:" ? "https" : undefined;
    if (protocol) {
      const backendPattern: RemotePattern = {
        protocol,
        hostname: url.hostname,
      };
      if (url.port) backendPattern.port = url.port;
      remotePatterns.push(backendPattern);
    }
  } catch {
    // ignore parse errors
  }
}

const devOrigins = (process.env.ALLOWED_DEV_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
// Content-Security-Policy-Report-Only diterapkan terlebih dahulu sebelum enforcement
// agar kompatibel dengan Next.js hydration, Cloudflare Turnstile, Google OAuth, dan aset gambar.
const cspReportOnly = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self' https://accounts.google.com",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.unsplash.com https://lh3.googleusercontent.com https://lh4.googleusercontent.com https://lh5.googleusercontent.com https://lh6.googleusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://challenges.cloudflare.com https://accounts.google.com",
  "frame-src 'self' https://challenges.cloudflare.com https://accounts.google.com",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(), interest-cohort=()",
  },
  { key: "Content-Security-Policy-Report-Only", value: cspReportOnly },
];

const nextConfig: NextConfig = {
  ...(devOrigins.length > 0 ? { allowedDevOrigins: devOrigins } : {}),
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  images: {
    remotePatterns,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
