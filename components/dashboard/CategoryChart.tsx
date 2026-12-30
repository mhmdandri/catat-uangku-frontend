"use client";
import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { PieChart as PieChartIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/accountHelpers";
import { resolveCategoryColor } from "@/lib/categoryColor";
import type { CategoryExpensePoint } from "@/lib/types/dashboard";
import type { Transaction } from "@/lib/types/transaction";

export type CategoryExpenseChartItem = {
  name: string;
  value: number;
  color: string;
};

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
    }));
  }

  const topItems = items.slice(0, maxItems).map((item) => ({
    name: item.name,
    value: item.amount,
    color: item.color || "#6b7280",
  }));
  const otherTotal = items
    .slice(maxItems)
    .reduce((acc, item) => acc + item.amount, 0);

  if (otherTotal > 0) {
    topItems.push({
      name: "Lainnya",
      value: otherTotal,
      color: "#6b7280",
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

  const activeTheme = mounted && resolvedTheme === "dark" ? "dark" : "light";

  const tooltipStyle = {
    backgroundColor: "var(--card)",
    borderColor: "var(--border)",
    color: "var(--foreground)",
  };

  const hasData = data.length > 0 && data.some((d) => d.value > 0);

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
      <h3 className="mb-3 sm:mb-4 text-base sm:text-lg text-foreground">
        {title}
      </h3>

      <div className="h-60 w-full min-w-0 sm:h-[300px]">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Skeleton className="h-44 w-44 rounded-full" />
          </div>
        ) : !hasData ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground">
            <PieChartIcon className="mb-2 h-10 w-10 opacity-40" />
            <p className="text-sm font-medium text-foreground">{emptyTitle}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {emptyDescription}
            </p>
          </div>
        ) : (
          <ResponsiveContainer
            width="100%"
            height={height}
            minWidth={0}
            initialDimension={{ width: 320, height }}
          >
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                }
                outerRadius={90}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={resolveCategoryColor(entry.color, activeTheme)}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={{ color: "var(--foreground)" }}
                itemStyle={{ color: "var(--foreground)" }}
                formatter={(value) =>
                  formatMoney(Number(value ?? 0), currency)
                }
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
