"use client";
import { useMemo, useState } from "react";
import { Calendar, Edit, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import CategoryIcon from "../ui/CategoryIcon";
import { Skeleton } from "../ui/skeleton";
import type { Transaction, TransactionType } from "@/lib/types/transaction";

type Props = {
  transactions: Transaction[];
  memberNameByUserId?: Record<string, string>;
  isLoading?: boolean;
  isActionDisabled?: boolean;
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
  onEdit,
  onDelete,
  onOpenAddTransaction,
  onOpenDateFilter,
}: Props) {
  const [filterType, setFilterType] = useState<"all" | TransactionType>("all");

  const filtered = useMemo(() => {
    if (filterType === "all") return transactions;
    return transactions.filter((t) => t.type === filterType);
  }, [filterType, transactions]);

  return (
    <Card className="shadow-sm">
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">Transaksi Grup</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenDateFilter && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={onOpenDateFilter}
                disabled={isLoading}
                className="gap-1.5"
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
                className="gap-1.5"
              >
                <Plus className="h-4 w-4" />
                Transaksi
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["all", "income", "expense"] as const).map((type) => (
            <Button
              key={type}
              type="button"
              size="sm"
              variant={filterType === type ? "default" : "outline"}
              onClick={() => setFilterType(type)}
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

      <CardContent className="space-y-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 rounded-lg border p-3"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
              <Skeleton className="h-4 w-24" />
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            Belum ada transaksi pada periode ini
          </div>
        ) : (
          filtered.map((t) => {
            const creatorName =
              memberNameByUserId[t.created_by_user_id] || "Anggota";
            const accountName = t.transaction_lines?.[0]?.account_name;
            const categoryName = t.category?.name || "Kategori";
            const meta = [creatorName, t.date, categoryName, accountName]
              .filter(Boolean)
              .join(" • ");

            return (
              <div
                key={t.id}
                className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CategoryIcon
                    iconName={t.category?.icon}
                    color={t.category?.color}
                    size={20}
                    showBackground
                  />

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {t.title || t.description || "-"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {meta}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
                  <div
                    className={`text-sm font-medium ${
                      t.type === "income"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400"
                    }`}
                  >
                    {t.type === "income" ? "+" : "-"} Rp{" "}
                    {Math.abs(t.total_amount ?? 0).toLocaleString("id-ID")}
                  </div>

                  {(onEdit || onDelete) && (
                    <div className="flex items-center gap-1">
                      {onEdit && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8"
                          onClick={() => onEdit(t.id)}
                          disabled={isActionDisabled}
                          title="Edit transaksi"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      )}
                      {onDelete && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-muted-foreground hover:text-red-600"
                          onClick={() => onDelete(t.id)}
                          disabled={isActionDisabled}
                          title="Hapus transaksi"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
