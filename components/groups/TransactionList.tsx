"use client";
import { useMemo, useState } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit,
  Plus,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import CategoryIcon from "../ui/CategoryIcon";
import { Skeleton } from "../ui/skeleton";
import type {
  Transaction,
  TransactionPagination,
  TransactionType,
} from "@/lib/types/transaction";

type Props = {
  transactions: Transaction[];
  memberNameByUserId?: Record<string, string>;
  isLoading?: boolean;
  isActionDisabled?: boolean;
  filterType?: "all" | TransactionType;
  onFilterTypeChange?: (type: "all" | TransactionType) => void;
  pagination?: TransactionPagination;
  onPageChange?: (page: number) => void;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  onOpenAddTransaction?: () => void;
  onOpenDateFilter?: () => void;
};

export default function TransactionList({
  transactions,
  memberNameByUserId = {},
  isLoading = false,
  isActionDisabled = false,
  filterType: filterTypeProp,
  onFilterTypeChange,
  pagination,
  onPageChange,
  onEdit,
  onDelete,
  onOpenAddTransaction,
  onOpenDateFilter,
}: Props) {
  const [localFilterType, setLocalFilterType] = useState<
    "all" | TransactionType
  >("all");
  const filterType = filterTypeProp ?? localFilterType;

  const handleFilterClick = (type: "all" | TransactionType) => {
    if (onFilterTypeChange) {
      onFilterTypeChange(type);
    } else {
      setLocalFilterType(type);
    }
  };

  const filtered = useMemo(() => {
    if (onFilterTypeChange || filterType === "all") return transactions;
    return transactions.filter((t) => t.type === filterType);
  }, [filterType, onFilterTypeChange, transactions]);

  const totalItems = pagination?.total_items ?? filtered.length;
  const currentPage = pagination?.page ?? 1;
  const totalPages = pagination?.total_pages ?? (totalItems > 0 ? 1 : 0);

  return (
    <Card className="gap-4 py-4 shadow-sm sm:gap-5 sm:py-6">
      <CardHeader className="flex flex-col gap-3 px-4 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <CardTitle className="text-base sm:text-lg">
              Transaksi Grup
            </CardTitle>
            {!isLoading && (
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                {totalItems}
              </span>
            )}
          </div>

          {(onOpenDateFilter || onOpenAddTransaction) && (
            <div className="flex w-full items-center gap-2 sm:w-auto">
              {onOpenDateFilter && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onOpenDateFilter}
                  disabled={isLoading}
                  className="flex-1 justify-center gap-1.5 sm:flex-initial"
                >
                  <Calendar className="h-4 w-4" />
                  Tanggal
                </Button>
              )}
              {onOpenAddTransaction && (
                <Button
                  type="button"
                  size="sm"
                  onClick={onOpenAddTransaction}
                  className="flex-1 justify-center gap-1.5 sm:flex-initial"
                >
                  <Plus className="h-4 w-4" />
                  Transaksi
                </Button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted/60 p-1 sm:inline-flex sm:w-fit">
          {(["all", "income", "expense"] as const).map((type) => (
            <Button
              key={type}
              type="button"
              size="sm"
              variant={filterType === type ? "default" : "ghost"}
              onClick={() => handleFilterClick(type)}
              className="h-8 whitespace-nowrap px-1.5 text-[11px] font-medium sm:px-3 sm:text-xs"
            >
              {type === "all"
                ? "Semua"
                : type === "income"
                ? "Pemasukan"
                : "Pengeluaran"}
            </Button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-2.5 px-4 sm:space-y-3 sm:px-6">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, idx) => (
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
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            Belum ada transaksi pada periode ini
          </div>
        ) : (
          filtered.map((t) => {
            const creatorName =
              memberNameByUserId[t.created_by_user_id] || "Anggota";
            const accountName = t.transaction_lines?.[0]?.account_name;
            const categoryName = t.category?.name || "Kategori";
            const mobileMeta = [categoryName, accountName, creatorName]
              .filter(Boolean)
              .join(" • ");
            const desktopMeta = [creatorName, t.date, categoryName, accountName]
              .filter(Boolean)
              .join(" • ");

            return (
              <div
                key={t.id}
                className="flex flex-col gap-2.5 rounded-xl border border-border/80 bg-card p-3 transition-colors hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-3.5"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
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
                    <p className="truncate text-xs text-muted-foreground sm:hidden">
                      {mobileMeta}
                    </p>
                    <p className="hidden truncate text-xs text-muted-foreground sm:block">
                      {desktopMeta}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 sm:shrink-0 sm:justify-end sm:gap-3 sm:border-t-0 sm:pt-0">
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums sm:hidden">
                    {t.date || "-"}
                  </span>

                  <div className="flex min-w-0 items-center justify-end gap-2 sm:gap-3">
                    <span
                      className={`whitespace-nowrap text-sm font-semibold tabular-nums ${
                        t.type === "income"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {t.type === "income" ? "+" : "-"} Rp{" "}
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
          })
        )}

        {!isLoading && totalPages > 1 && (
          <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
            <p className="text-xs text-muted-foreground tabular-nums">
              Hal {currentPage} / {totalPages}
              <span className="hidden sm:inline"> • {totalItems} transaksi</span>
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-8 w-8"
                onClick={() => onPageChange?.(currentPage - 1)}
                disabled={isActionDisabled || currentPage <= 1}
                aria-label="Halaman sebelumnya"
                title="Halaman sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="h-8 w-8"
                onClick={() => onPageChange?.(currentPage + 1)}
                disabled={isActionDisabled || currentPage >= totalPages}
                aria-label="Halaman berikutnya"
                title="Halaman berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
