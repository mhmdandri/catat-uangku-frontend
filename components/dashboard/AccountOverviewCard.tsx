"use client";
import Link from "next/link";
import { ArrowRight, CreditCard, Plus } from "lucide-react";
import type { Account } from "@/lib/types/account";
import { accountTypeStyles, formatMoney } from "@/lib/accountHelpers";
import { Skeleton } from "@/components/ui/skeleton";

interface AccountOverviewCardProps {
  accounts: Account[];
  isLoading?: boolean;
}

export function AccountOverviewCard({
  accounts,
  isLoading = false,
}: AccountOverviewCardProps) {
  const visibleAccounts = accounts.slice(0, 4);

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
      <div className="mb-3 sm:mb-4 flex items-center justify-between gap-3">
        <h3 className="text-base sm:text-lg text-foreground">Rekening Saya</h3>
        <Link
          href="/dashboard/accounts"
          className="flex items-center gap-1 text-xs sm:text-sm text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
        >
          Kelola
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
      ) : visibleAccounts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border py-6 text-center">
          <CreditCard className="mb-2 h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm font-medium text-foreground">
            Belum ada rekening
          </p>
          <p className="mt-1 mb-3 max-w-[220px] text-xs text-muted-foreground">
            Buat rekening dulu sebelum mencatat transaksi.
          </p>
          <Link
            href="/dashboard/accounts"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Rekening
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleAccounts.map((acc) => {
            const style = accountTypeStyles[acc.type] ?? accountTypeStyles.bank;
            const Icon = style.icon;
            const currency = acc.currency || "IDR";
            return (
              <div
                key={acc.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/70 p-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className={`shrink-0 rounded-lg p-1.5 ${style.color}`}>
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {acc.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground uppercase">
                      {acc.type}
                      {acc.scope === "group" ? " • Grup" : ""}
                      {!acc.is_active ? " • Nonaktif" : ""}
                    </p>
                  </div>
                </div>
                <p className="shrink-0 text-sm font-medium text-foreground">
                  {formatMoney(acc.balance ?? 0, currency)}
                </p>
              </div>
            );
          })}
          {accounts.length > visibleAccounts.length && (
            <p className="text-center text-xs text-muted-foreground">
              +{accounts.length - visibleAccounts.length} rekening lainnya
            </p>
          )}
        </div>
      )}
    </div>
  );
}
