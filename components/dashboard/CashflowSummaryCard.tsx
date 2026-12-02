"use client";
import { ArrowUpDown, TrendingDown, TrendingUp } from "lucide-react";
import { formatMoney } from "@/lib/accountHelpers";
import type {
  CategoryExpensePoint,
  CurrentMonthSummary,
} from "@/lib/types/dashboard";
import { Skeleton } from "@/components/ui/skeleton";

interface CashflowSummaryCardProps {
  currentMonth: CurrentMonthSummary;
  topCategory?: CategoryExpensePoint;
  currency?: string;
  isLoading?: boolean;
}

export function CashflowSummaryCard({
  currentMonth,
  topCategory,
  currency = "IDR",
  isLoading = false,
}: CashflowSummaryCardProps) {
  const isPositive = currentMonth.net_cashflow >= 0;

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
      <h3 className="mb-3 sm:mb-4 text-base sm:text-lg text-foreground">
        Ringkasan Bulan Ini
      </h3>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
            <div className="flex items-center gap-2">
              {isPositive ? (
                <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600 dark:text-red-400" />
              )}
              <span className="text-sm text-muted-foreground">
                Arus Kas Bersih
              </span>
            </div>
            <span
              className={`text-sm font-semibold ${
                isPositive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
              }`}
            >
              {isPositive ? "+" : "-"}
              {formatMoney(Math.abs(currentMonth.net_cashflow), currency)}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border/70 p-3">
            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Total Transaksi
              </span>
            </div>
            <span className="text-sm font-medium text-foreground">
              {currentMonth.transaction_count} transaksi
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border/70 p-3">
            <span className="text-sm text-muted-foreground">
              Pengeluaran Terbesar
            </span>
            {topCategory ? (
              <span className="text-right text-sm font-medium text-foreground">
                {topCategory.name} ({formatMoney(topCategory.amount, currency)})
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">Belum ada</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
