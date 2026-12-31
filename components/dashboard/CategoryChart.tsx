"use client";
import {
  useMemo,
  useSyncExternalStore,
  useState,
  type KeyboardEvent,
} from "react";
import { useTheme } from "next-themes";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { ChevronRight, PieChart as PieChartIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import CategoryIcon from "@/components/ui/CategoryIcon";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatMoney } from "@/lib/accountHelpers";
import {
  getAdaptiveCategoryColorVars,
  normalizeHexColor,
  resolveCategoryColor,
} from "@/lib/categoryColor";
import type { CategoryExpensePoint } from "@/lib/types/dashboard";
import type { Transaction } from "@/lib/types/transaction";

export type CategoryExpenseChartItem = {
  name: string;
  value: number;
  color: string;
  icon?: string;
  /** Kategori penyusun slice "Lainnya". */
  children?: CategoryExpenseChartItem[];
};

function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return [h, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const hue2rgb = (p: number, q: number, t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v * 255)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(hue2rgb(p, q, h / 360 + 1 / 3))}${toHex(
    hue2rgb(p, q, h / 360)
  )}${toHex(hue2rgb(p, q, h / 360 - 1 / 3))}`.toUpperCase();
}

/**
 * Warna slice mengikuti warna kategori/ikon. Jika beberapa kategori memakai
 * warna yang sama, turunan hue otomatis dibuat unik agar slice tetap terbedakan.
 */
function buildDistinctCategoryColors(
  items: CategoryExpenseChartItem[],
  theme: "light" | "dark"
): string[] {
  const used = new Set<string>();
  return items.map((item) => {
    const base = resolveCategoryColor(item.color, theme);
    const baseHex = normalizeHexColor(base);
    if (!baseHex) {
      used.add(base);
      return base;
    }
    let candidate = baseHex;
    if (used.has(candidate)) {
      const [h, s, l] = hexToHsl(baseHex);
      let step = 1;
      while (used.has(candidate) && step <= 12) {
        candidate = hslToHex((h + 137.508 * step) % 360, s, l);
        step += 1;
      }
    }
    used.add(candidate);
    return candidate;
  });
}

/** Groups category expenses into top categories plus a combined "Lainnya" slice for donut/pie charts. */
export function toCategoryExpenseChartData(
  items: CategoryExpensePoint[] = [],
  maxItems = 5
): CategoryExpenseChartItem[] {
  if (items.length <= maxItems) {
    return items.map((item) => ({
      name: item.name,
      value: item.amount,
      color: item.color || "#6b7280",
      icon: item.icon || "Circle",
    }));
  }

  const topItems: CategoryExpenseChartItem[] = items.slice(0, maxItems).map((item) => ({
    name: item.name,
    value: item.amount,
    color: item.color || "#6b7280",
    icon: item.icon || "Circle",
  }));
  const otherTotal = items
    .slice(maxItems)
    .reduce((acc, item) => acc + item.amount, 0);

  if (otherTotal > 0) {
    topItems.push({
      name: "Lainnya",
      value: otherTotal,
      color: "#6b7280",
      icon: "MoreHorizontal",
      children: items.slice(maxItems).map((item) => ({
        name: item.name,
        value: item.amount,
        color: item.color || "#6b7280",
        icon: item.icon || "Circle",
      })),
    });
  }
  return topItems;
}

/** Fallback aggregation when summary.expense_by_category is not present. */
export function summarizeExpenseCategoriesFromTransactions(
  transactions: Transaction[]
): CategoryExpensePoint[] {
  const byCategory = new Map<string, CategoryExpensePoint>();

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const categoryId = tx.category?.id || tx.category_id || "uncategorized";
    const existing = byCategory.get(categoryId);
    const amount = Math.abs(tx.total_amount ?? 0);

    if (existing) {
      existing.amount += amount;
    } else {
      byCategory.set(categoryId, {
        category_id: categoryId,
        name: tx.category?.name || "Lainnya",
        color: tx.category?.color || "#6b7280",
        icon: tx.category?.icon || "Circle",
        amount,
      });
    }
  }

  return Array.from(byCategory.values()).sort((a, b) => b.amount - a.amount);
}

interface CategoryExpenseChartProps {
  data: CategoryExpenseChartItem[];
  title?: string;
  height?: number;
  currency?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  isLoading?: boolean;
}

const emptySubscribe = () => () => {};

export function CategoryExpenseChart({
  data,
  title = "Pengeluaran per Kategori",
  height = 300,
  currency = "IDR",
  emptyTitle = "Belum ada pengeluaran bulan ini",
  emptyDescription = "Proporsi pengeluaran berdasarkan kategori akan muncul otomatis.",
  isLoading = false,
}: CategoryExpenseChartProps) {
  const { resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const activeTheme = mounted && resolvedTheme === "dark" ? "dark" : "light";
  const displayColors = useMemo(
    () => buildDistinctCategoryColors(data, activeTheme),
    [data, activeTheme]
  );

  const hasData = data.length > 0 && data.some((d) => d.value > 0);
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const othersItem = data.find(
    (item) => item.name === "Lainnya" && item.children?.length
  );
  const formatPercent = (value: number) => {
    if (total <= 0) return "0%";
    const pct = (value / total) * 100;
    return pct > 0 && pct < 1
      ? `${pct.toFixed(1)}%`
      : `${Math.round(pct)}%`;
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <h3 className="mb-4 text-base text-foreground sm:text-lg">{title}</h3>

      {isLoading ? (
        <div className="flex h-56 items-center justify-center">
          <Skeleton className="h-44 w-44 rounded-full" />
        </div>
      ) : !hasData ? (
        <div className="flex h-56 flex-col items-center justify-center text-center text-muted-foreground">
          <PieChartIcon className="mb-2 h-10 w-10 opacity-40" />
          <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {emptyDescription}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:gap-5">
          {/* Donut */}
          <div
            className="relative h-[210px] w-full shrink-0 sm:h-[240px] sm:w-[220px]"
            style={{ minHeight: height }}
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              initialDimension={{ width: 220, height }}
            >
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={activeIndex === null ? 88 : 94}
                  paddingAngle={1.5}
                  cornerRadius={3.5}
                  stroke="var(--card)"
                  strokeWidth={2}
                  onMouseEnter={(_, index) => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onClick={(_, index) => {
                    if (data[index]?.children?.length) setDetailOpen(true);
                  }}
                >
                  {data.map((entry, index) => (
                    <Cell
                      key={`cell-${entry.name}-${index}`}
                      fill={displayColors[index] ?? entry.color}
                      fillOpacity={
                        activeIndex === null || activeIndex === index
                          ? 1
                          : 0.55
                      }
                      className={`transition-opacity duration-200 outline-none ${
                        entry.children?.length ? "cursor-pointer" : ""
                      }`}
                    />
                  ))}
                </Pie>
                <Tooltip
                  cursor={false}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0]
                      .payload as CategoryExpenseChartItem;
                    return (
                      <div className="rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
                        <p className="font-medium text-foreground">
                          {item.name}
                        </p>
                        <p className="mt-0.5 tabular-nums text-muted-foreground">
                          {formatMoney(item.value, currency)} ·{" "}
                          {formatPercent(item.value)}
                        </p>
                      </div>
                    );
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Total
              </span>
              <span className="mt-0.5 max-w-[115px] truncate text-sm font-semibold tabular-nums text-foreground sm:text-base">
                {formatMoney(total, currency)}
              </span>
            </div>
          </div>

          {/* Legend with category icon + color */}
          <ul
            className="flex w-full min-w-0 flex-1 flex-col gap-1"
            aria-label={`${title} - daftar kategori`}
          >
            {data.map((entry, index) => {
              const active = activeIndex === index;
              const effectiveColor = displayColors[index] ?? entry.color;
              const adaptiveVars = getAdaptiveCategoryColorVars(effectiveColor);
              const hasDetails = Boolean(entry.children?.length);
              const openDetails = () => {
                if (hasDetails) setDetailOpen(true);
              };
              const onKeyDown = (event: KeyboardEvent<HTMLLIElement>) => {
                if (!hasDetails) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openDetails();
                }
              };
              return (
                <li
                  key={`legend-${entry.name}-${index}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onClick={openDetails}
                  onKeyDown={onKeyDown}
                  role={hasDetails ? "button" : undefined}
                  tabIndex={hasDetails ? 0 : undefined}
                  title={hasDetails ? "Lihat rincian kategori" : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors ${
                    active ? "bg-muted" : ""
                  } ${hasDetails ? "cursor-pointer hover:bg-muted focus-visible:bg-muted focus-visible:outline-none" : ""}`}
                >
                  <span
                    className="category-adaptive flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      ...adaptiveVars,
                      backgroundColor: "var(--category-bg)",
                    }}
                  >
                    <CategoryIcon
                      iconName={entry.icon}
                      color="var(--category-color)"
                      size={15}
                      showBackground={false}
                      adaptToTheme={false}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 text-xs font-medium text-foreground">
                      <span className="truncate">{entry.name}</span>
                      <span className="flex shrink-0 items-center gap-1 tabular-nums text-muted-foreground">
                        {formatPercent(entry.value)}
                        {hasDetails && (
                          <ChevronRight className="h-3 w-3" aria-hidden="true" />
                        )}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[11px] tabular-nums text-muted-foreground">
                      {formatMoney(entry.value, currency)}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Rincian Kategori Lainnya</DialogTitle>
            <DialogDescription>
              Kategori di luar 5 pengeluaran terbesar pada periode ini.
            </DialogDescription>
          </DialogHeader>
          <ul className="max-h-[55vh] space-y-1 overflow-y-auto py-1">
            {(othersItem?.children ?? []).map((child, index) => {
              const childColor = resolveCategoryColor(child.color, activeTheme);
              const childVars = getAdaptiveCategoryColorVars(childColor);
              return (
                <li
                  key={`other-${child.name}-${index}`}
                  className="flex items-center gap-2.5 rounded-lg px-2 py-1.5"
                >
                  <span
                    className="category-adaptive flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      ...childVars,
                      backgroundColor: "var(--category-bg)",
                    }}
                  >
                    <CategoryIcon
                      iconName={child.icon}
                      color="var(--category-color)"
                      size={15}
                      showBackground={false}
                      adaptToTheme={false}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 text-xs font-medium text-foreground">
                      <span className="truncate">{child.name}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {formatPercent(child.value)}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[11px] tabular-nums text-muted-foreground">
                      {formatMoney(child.value, currency)}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
