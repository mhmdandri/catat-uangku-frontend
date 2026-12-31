const DEFAULT_SITE_URL = "http://localhost:3000";

function normalizeSiteUrl(raw?: string): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return trimmed.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function getSiteUrl() {
  const fromEnv = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (fromEnv) {
    return fromEnv;
  }

  const vercelHost = process.env.VERCEL_URL?.trim();
  if (vercelHost) {
    const fromVercel = normalizeSiteUrl(`https://${vercelHost}`);
    if (fromVercel) {
      return fromVercel;
    }
  }

  return DEFAULT_SITE_URL;
}

export const siteConfig = {
  name: "Natakas",
  title: "Natakas - Aplikasi pencatat keuangan pribadi",
  tagline: "Kelola Keuangan Lebih Mudah dan Terorganisir",
  description:
    "Catat pemasukan dan pengeluaran, pantau anggaran, dan capai tujuan finansial dengan Natakas.",
  locale: "id_ID",
  keywords: [
    "natakas",
    "catat keuangan",
    "pencatat keuangan",
    "keuangan pribadi",
    "budgeting",
    "aplikasi keuangan",
  ],
  ogImage: "/opengraph-image",
  twitterImage: "/twitter-image",
  url: getSiteUrl(),
};
