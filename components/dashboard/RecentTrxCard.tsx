"use client";
import Link from "next/link";
import { ArrowRight, ReceiptText } from "lucide-react";
import type { Transaction } from "@/lib/types/transaction";
import TransactionMobileList from "@/components/transactions/TransactionMobileList";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Props {
  transactions: Transaction[];
  isLoading?: boolean;
}

export function RecentTransactionsCard({
  transactions,
  isLoading = false,
}: Props) {
  const recentTransactions = transactions.slice(0, 10);

  return (
    <div className="flex w-full flex-col rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm lg:col-span-2">
      <div className="mb-3 sm:mb-4 flex shrink-0 items-center justify-between gap-3">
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

      {!isLoading && recentTransactions.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border py-10 text-center">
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
        <ScrollArea className="w-full [&_[data-slot=scroll-area-viewport]]:max-h-[420px] lg:[&_[data-slot=scroll-area-viewport]]:max-h-[500px] [&_[data-slot=scroll-area-viewport]>div]:!block">
          <TransactionMobileList
            transactions={recentTransactions}
            isLoading={isLoading}
            className="w-full space-y-2.5"
          />
        </ScrollArea>
      )}
    </div>
  );
}
