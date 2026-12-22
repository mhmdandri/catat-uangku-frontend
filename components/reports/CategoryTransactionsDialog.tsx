"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Edit,
  Search,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react";
import CategoryIcon from "@/components/ui/CategoryIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatMoney } from "@/lib/accountHelpers";
import type { CategoryBreakdownItem } from "@/lib/types/report";
import type { Transaction } from "@/lib/types/transaction";

type CategoryTransactionsDialogProps = {
  open: boolean;
  onClose: () => void;
  category: CategoryBreakdownItem | null;
  transactions: Transaction[];
  currency: string;
  periodLabel: string;
  memberNameById?: Map<string, string>;
  detailLink: string;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
  isActionDisabled?: boolean;
};

function getAccountNames(tx: Transaction): string {
  const names = (tx.transaction_lines ?? [])
    .map((line) => line.account_name?.trim())
    .filter((name): name is string => Boolean(name));
  return Array.from(new Set(names)).join(", ");
}

export default function CategoryTransactionsDialog({
  open,
  onClose,
  category,
  transactions,
  currency,
  periodLabel,
  memberNameById,
  detailLink,
  onEdit,
  onDelete,
  isActionDisabled = false,
}: CategoryTransactionsDialogProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const handleClose = () => {
    setSearchQuery("");
    onClose();
  };

  const isIncome = category?.type === "income";
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTransactions = useMemo(() => {
    if (!normalizedQuery) return transactions;
    return transactions.filter((tx) => {
      const accountNames = getAccountNames(tx);
      const memberName = memberNameById?.get(tx.created_by_user_id) ?? "";
      const haystack = [
        tx.title,
        tx.description,
        tx.date,
        accountNames,
        memberName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [memberNameById, normalizedQuery, transactions]);

  const filteredTotal = useMemo(
    () =>
      filteredTransactions.reduce(
        (sum, tx) => sum + Math.abs(tx.total_amount ?? 0),
        0,
      ),
    [filteredTransactions],
  );

  return (
    <Dialog
      open={open && Boolean(category)}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) handleClose();
      }}
    >
      <DialogContent className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        {category && (
          <>
            {/* Sticky Header & Summary */}
            <div className="space-y-3 border-b border-border/70 px-5 pt-5 pb-4 sm:px-6">
              <DialogHeader className="pr-8 text-left">
                <div className="flex items-center gap-3">
                  <CategoryIcon
                    iconName={category.icon}
                    color={category.color}
                    size={20}
                    showBackground
                    className="shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <DialogTitle className="truncate text-base sm:text-lg">
                        {category.name}
                      </DialogTitle>
                      <Badge
                        variant="secondary"
                        className={`text-[11px] ${
                          isIncome
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            : "bg-red-500/10 text-red-700 dark:text-red-300"
                        }`}
                      >
                        {isIncome ? "Pemasukan" : "Pengeluaran"}
                      </Badge>
                    </div>
                    <DialogDescription className="mt-0.5 text-xs sm:text-sm">
                      Periode {periodLabel}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-muted/40 px-3.5 py-2.5">
                <div>
                  <p className="text-[11px] text-muted-foreground">
                    Total {isIncome ? "pemasukan" : "pengeluaran"} kategori
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {category.transaction_count} transaksi •{" "}
                    {category.percentage}% dari total{" "}
                    {isIncome ? "pemasukan" : "pengeluaran"}
                  </p>
                </div>
                <p
                  className={`text-base font-semibold tabular-nums sm:text-lg ${
                    isIncome
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {isIncome ? "+" : "-"}
                  {formatMoney(category.amount, currency)}
                </p>
              </div>

              {transactions.length > 5 && (
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari transaksi, rekening, atau tanggal..."
                    className="h-9 pr-8 pl-9 text-sm"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Hapus pencarian"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Scrollable Transactions List */}
            <ScrollArea className="w-full [&_[data-slot=scroll-area-viewport]]:max-h-[min(50vh,420px)] [&_[data-slot=scroll-area-viewport]>div]:!block">
              <div className="px-5 py-4 sm:px-6">
                {filteredTransactions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                    {normalizedQuery
                      ? `Tidak ada transaksi yang cocok dengan "${searchQuery.trim()}".`
                      : "Tidak ada transaksi untuk kategori ini pada periode yang dipilih."}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {normalizedQuery && (
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                          Menampilkan {filteredTransactions.length} dari{" "}
                          {transactions.length} transaksi
                        </span>
                        <span className="font-medium tabular-nums text-foreground">
                          Subtotal: {formatMoney(filteredTotal, currency)}
                        </span>
                      </div>
                    )}

                    {filteredTransactions.map((tx) => {
                      const txIsIncome = tx.type === "income";
                      const accountNames = getAccountNames(tx);
                      const memberName = memberNameById?.get(
                        tx.created_by_user_id,
                      );
                      const titleText = tx.title || tx.description || "-";
                      const showDescription =
                        Boolean(tx.description) && tx.description !== tx.title;

                      return (
                        <div
                          key={tx.id}
                          className="flex flex-col gap-2 rounded-xl border border-border/70 p-3 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="truncate text-sm font-medium text-foreground">
                              {titleText}
                            </p>
                            {showDescription && (
                              <p className="line-clamp-2 text-xs text-muted-foreground">
                                {tx.description}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Calendar className="h-3 w-3 shrink-0" />
                                {tx.date}
                              </span>
                              {accountNames && (
                                <span className="inline-flex min-w-0 items-center gap-1">
                                  <Wallet className="h-3 w-3 shrink-0" />
                                  <span className="truncate">
                                    {accountNames}
                                  </span>
                                </span>
                              )}
                              {memberName && (
                                <span className="inline-flex min-w-0 items-center gap-1">
                                  <User className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{memberName}</span>
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2 sm:shrink-0 sm:justify-end sm:border-t-0 sm:pt-0">
                            <span
                              className={`whitespace-nowrap text-sm font-semibold tabular-nums ${
                                txIsIncome
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-red-600 dark:text-red-400"
                              }`}
                            >
                              {txIsIncome ? "+" : "-"}
                              {formatMoney(
                                Math.abs(tx.total_amount ?? 0),
                                currency,
                              )}
                            </span>

                            {(onEdit || onDelete) && !tx.is_transfer && (
                              <div className="flex shrink-0 items-center gap-0.5">
                                {onEdit && (
                                  <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7 text-muted-foreground hover:text-foreground sm:h-8 sm:w-8"
                                    onClick={() => onEdit(tx)}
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
                                    className="h-7 w-7 text-muted-foreground hover:text-red-600 dark:hover:text-red-400 sm:h-8 sm:w-8"
                                    onClick={() => onDelete(tx)}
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
                      );
                    })}
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Footer */}
            <div className="flex items-center justify-between gap-2 border-t border-border/70 px-5 py-3.5 sm:px-6">
              <Link
                href={detailLink}
                onClick={handleClose}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 sm:text-sm"
              >
                Lihat semua transaksi
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClose}
              >
                Tutup
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
