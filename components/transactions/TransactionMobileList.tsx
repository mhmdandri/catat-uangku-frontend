"use client";

import { Edit, Trash2, Users } from "lucide-react";
import type { Transaction } from "@/lib/types/transaction";
import CategoryIcon from "@/components/ui/CategoryIcon";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type Props = {
  transactions: Transaction[];
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  isLoading?: boolean;
  isActionDisabled?: boolean;
  className?: string;
};

/** Renders a symmetric mobile-first card list for personal and filtered transactions. */
export default function TransactionMobileList({
  transactions,
  onEdit,
  onDelete,
  isLoading = false,
  isActionDisabled = false,
  className = "space-y-2.5 px-3.5 sm:px-6 md:hidden",
}: Props) {
  if (!isLoading && transactions.length === 0) {
    return null;
  }

  return (
    <div className={className}>
      {isLoading
        ? Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-2.5 rounded-xl border border-border/80 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-3.5"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-3/5 max-w-44" />
                  <Skeleton className="h-3 w-4/5 max-w-60" />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
                <Skeleton className="h-3 w-20 sm:hidden" />
                <Skeleton className="h-4 w-24 shrink-0" />
              </div>
            </div>
          ))
        : transactions.map((t) => {
            const accountName = t.transaction_lines?.[0]?.account_name;
            const categoryName = t.category?.name || "Tanpa Kategori";
            const meta = [categoryName, accountName]
              .filter(Boolean)
              .join(" • ");
            const isIncome = t.type === "income";
            const isGroup = t.scope === "group" || Boolean(t.group_id);

            return (
              <div
                key={t.id}
                className="flex flex-col gap-2.5 rounded-xl border border-border/80 bg-card p-3 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-3.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <CategoryIcon
                    iconName={t.category?.icon}
                    color={t.category?.color}
                    size={20}
                    showBackground
                    className="shrink-0"
                  />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="truncate text-sm font-medium text-foreground">
                      {t.title || t.description || "-"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {meta}
                    </p>
                  </div>

                  {isGroup && (
                    <span
                      title="Transaksi Grup"
                      aria-label="Transaksi Grup"
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
                    >
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 sm:shrink-0 sm:justify-end sm:gap-3 sm:border-t-0 sm:pt-0">
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {t.date || "-"}
                  </span>

                  <div className="flex min-w-0 items-center justify-end gap-2 sm:gap-3">
                    <span
                      className={`whitespace-nowrap text-sm font-semibold tabular-nums ${
                        isIncome
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {isIncome ? "+" : "-"} Rp{" "}
                      {Math.abs(t.total_amount ?? 0).toLocaleString("id-ID")}
                    </span>

                    {(onEdit || onDelete) && (
                      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                        {onEdit && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
                            onClick={() => onEdit(t.id)}
                            disabled={isActionDisabled}
                            title="Edit transaksi"
                            aria-label="Edit transaksi"
                          >
                            <Edit className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          </Button>
                        )}
                        {onDelete && (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-muted-foreground hover:text-red-600 sm:h-8 sm:w-8"
                            onClick={() => onDelete(t.id)}
                            disabled={isActionDisabled}
                            title="Hapus transaksi"
                            aria-label="Hapus transaksi"
                          >
                            <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
    </div>
  );
}
