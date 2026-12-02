"use client";
import Link from "next/link";
import { ArrowRight, ReceiptText } from "lucide-react";
import type { Transaction } from "@/lib/types/transaction";
import CategoryIcon from "@/components/ui/CategoryIcon";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  transactions: Transaction[];
  isLoading?: boolean;
}

export function RecentTransactionsCard({
  transactions,
  isLoading = false,
}: Props) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm lg:col-span-2">
      <div className="mb-3 sm:mb-4 flex items-center justify-between gap-3">
        <h3 className="text-base sm:text-lg text-foreground">
          Transaksi Terbaru
        </h3>
        <Link
          href="/dashboard/transactions"
          className="flex items-center gap-1 text-xs sm:text-sm text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
        >
          Lihat Semua
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-2.5 sm:space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 rounded-lg border border-border/80 dark:border-white/5 p-3"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-28" />
                </div>
              </div>
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      ) : transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-10 text-center">
          <ReceiptText className="mb-2 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm font-medium text-foreground">
            Belum ada transaksi
          </p>
          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
            Tambahkan transaksi pertama kamu untuk mulai memantau pemasukan dan
            pengeluaran.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 sm:space-y-3">
          {transactions.map((transaction) => {
            const accountName = transaction.transaction_lines?.[0]?.account_name;
            const categoryName = transaction.category?.name || "Tanpa Kategori";
            const meta = [categoryName, accountName, transaction.date]
              .filter(Boolean)
              .join(" • ");

            return (
              <div
                key={transaction.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/80 dark:border-white/5 p-3 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <CategoryIcon
                    iconName={transaction.category?.icon}
                    color={transaction.category?.color}
                    size={20}
                    showBackground={true}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {transaction.title || transaction.description || "-"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {meta}
                    </p>
                  </div>
                </div>
                <p
                  className={`shrink-0 text-sm font-medium ${
                    transaction.type === "income"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {transaction.type === "income" ? "+" : "-"} Rp{" "}
                  {Math.abs(transaction.total_amount ?? 0).toLocaleString(
                    "id-ID"
                  )}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
