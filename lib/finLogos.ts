import { FIN_LOGO_CATALOG, type FinLogoCatalogItem } from "./finLogosData";
import type { AccountType } from "./types/account";

export type { FinLogoCatalogItem };

export const POPULAR_BANK_SLUGS: readonly string[] = [
  "bca",
  "mandiri",
  "bri",
  "bni",
  "bsi",
  "seabank",
  "jago",
  "blu-bca",
  "cimb-niaga",
  "permata",
  "danamon",
  "ocbc-nisp",
  "btn",
  "jenius",
  "superbank",
  "bank-saqu",
  "bnc",
  "allo",
];

export const POPULAR_EWALLET_SLUGS: readonly string[] = [
  "gopay",
  "ovo",
  "dana",
  "shopee-pay",
  "linkaja",
  "astra-pay",
  "i-saku",
  "doku-wallet",
];

const catalogBySlug = new Map<string, FinLogoCatalogItem>(
  FIN_LOGO_CATALOG.map((item) => [item.slug, item])
);

const catalogByAlias = new Map<string, FinLogoCatalogItem>();
for (const item of FIN_LOGO_CATALOG) {
  for (const alias of item.aliases) {
    const key = alias.toLowerCase();
    if (!catalogByAlias.has(key)) {
      catalogByAlias.set(key, item);
    }
  }
}

export function getFinLogoByCode(
  code?: string | null
): FinLogoCatalogItem | null {
  if (!code) return null;
  const normalized = code.trim().toLowerCase();
  if (!normalized) return null;
  return catalogBySlug.get(normalized) ?? catalogByAlias.get(normalized) ?? null;
}

export function getFinLogoSrc(code?: string | null): string | null {
  const item = getFinLogoByCode(code);
  return item ? `/finlogos/${item.slug}.svg` : null;
}

export function getProvidersByAccountType(
  type: AccountType
): { popular: FinLogoCatalogItem[]; all: FinLogoCatalogItem[] } {
  if (type === "cash") {
    return { popular: [], all: [] };
  }
  const all = FIN_LOGO_CATALOG.filter((item) => item.type === type);
  const popularSlugs =
    type === "bank" ? POPULAR_BANK_SLUGS : POPULAR_EWALLET_SLUGS;
  const popularSet = new Set(popularSlugs);
  const popular = popularSlugs
    .map((slug) => catalogBySlug.get(slug))
    .filter(
      (item): item is FinLogoCatalogItem =>
        item !== undefined && item.type === type
    );
  const rest = all.filter((item) => !popularSet.has(item.slug));
  return { popular, all: [...popular, ...rest] };
}

export function filterProviders(
  items: readonly FinLogoCatalogItem[],
  query: string
): FinLogoCatalogItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  return items.filter(
    (item) =>
      item.name.toLowerCase().includes(q) ||
      item.slug.includes(q) ||
      item.aliases.some((alias) => alias.toLowerCase().includes(q))
  );
}
