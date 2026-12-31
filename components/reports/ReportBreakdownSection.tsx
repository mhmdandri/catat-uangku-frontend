"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpDown,
  ChevronRight,
  CreditCard,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import TitleCard from "@/components/dashboard/TitleCard";
import { MonthlyFinanceChart } from "@/components/dashboard/MonthlyChart";
import {
  CategoryExpenseChart,
  type CategoryExpenseChartItem,
} from "@/components/dashboard/CategoryChart";
import CategoryTransactionsDialog from "@/components/reports/CategoryTransactionsDialog";
import EditTransaction from "@/components/transactions/EditTransaction";
import DialogDelete from "@/components/DialogDelete";
import CategoryIcon from "@/components/ui/CategoryIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { accountTypeStyles, formatMoney } from "@/lib/accountHelpers";
import { del } from "@/lib/axios";
import { getAdaptiveCategoryColorVars } from "@/lib/categoryColor";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import { toastError, toastSuccess } from "@/lib/toast";
import type { AccountType } from "@/lib/types/account";
import type {
  CategoryBreakdownItem,
  GroupReport,
  PersonalReport,
} from "@/lib/types/report";
import type { Transaction } from "@/lib/types/transaction";

type Props = {
  report: PersonalReport | GroupReport;
  periodLabel: string;
  isGroupReport?: boolean;
  groupHref?: string;
  onTransactionMutated?: () => void | Promise<void>;
  isRefreshing?: boolean;
};

const NIL_UUID = "00000000-0000-0000-0000-000000000000";

const ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

function toPieData(
  items: CategoryBreakdownItem[],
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
  const top: CategoryExpenseChartItem[] = items.slice(0, maxItems).map((item) => ({
    name: item.name,
    value: item.amount,
    color: item.color || "#6b7280",
    icon: item.icon || "Circle",
  }));
  const otherTotal = items
    .slice(maxItems)
    .reduce((sum, item) => sum + item.amount, 0);
  if (otherTotal > 0) {
    top.push({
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
  return top;
}

export default function ReportBreakdownSection({
  report,
  periodLabel,
  isGroupReport = false,
  groupHref,
  onTransactionMutated,
  isRefreshing = false,
}: Props) {
  const [categoryTab, setCategoryTab] = useState<"expense" | "income">(
    "expense"
  );
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<{
    categoryId: string;
    type: "expense" | "income";
  } | null>(null);
  const [editingTransaction, setEditingTransaction] =
    useState<Transaction | null>(null);
  const [deletingTransaction, setDeletingTransaction] =
    useState<Transaction | null>(null);
  const [isDeletingTransaction, setIsDeletingTransaction] = useState(false);

  const { summary } = report;
  const currency = summary.currency || "IDR";
  const isNetPositive = summary.net_cashflow >= 0;
  const isGroupAdmin =
    isGroupReport &&
    "role" in report &&
    (report.role === "owner" || report.role === "admin");

  const handleConfirmDeleteTransaction = useCallback(async () => {
    if (!deletingTransaction || isDeletingTransaction) return;
    setIsDeletingTransaction(true);
    try {
      await del(`/transactions/${deletingTransaction.id}`);
      setDeletingTransaction(null);
      toastSuccess("Transaksi berhasil dihapus");
      await onTransactionMutated?.();
    } catch (error) {
      toastError(
        getFriendlyErrorMessage(error, {
          context: "transaction",
          fallback: "Gagal menghapus transaksi. Silakan coba lagi.",
        })
      );
    } finally {
      setIsDeletingTransaction(false);
    }
  }, [deletingTransaction, isDeletingTransaction, onTransactionMutated]);

  const monthlyData = useMemo(
    () =>
      report.monthly_trend.map((point) => ({
        month: point.label,
        income: point.income,
        expense: point.expense,
      })),
    [report.monthly_trend]
  );

  const expensePieData = useMemo(
    () => toPieData(report.expense_by_category),
    [report.expense_by_category]
  );

  const activeCategories =
    categoryTab === "expense"
      ? report.expense_by_category
      : report.income_by_category;

  const memberBreakdown = useMemo(
    () => ("member_breakdown" in report ? report.member_breakdown : []),
    [report]
  );

  const memberNameById = useMemo(() => {
    if (!isGroupReport || memberBreakdown.length === 0) return undefined;
    return new Map(memberBreakdown.map((member) => [member.user_id, member.name]));
  }, [isGroupReport, memberBreakdown]);

  const selectedCategory = useMemo(() => {
    if (!selectedCategoryKey) return null;
    const list =
      selectedCategoryKey.type === "expense"
        ? report.expense_by_category
        : report.income_by_category;
    return (
      list.find((item) => item.category_id === selectedCategoryKey.categoryId) ??
      null
    );
  }, [
    report.expense_by_category,
    report.income_by_category,
    selectedCategoryKey,
  ]);

  const selectedCategoryTransactions = useMemo(() => {
    if (!selectedCategory) return [];
    return report.transactions.filter((tx) => {
      if (tx.is_transfer || tx.type !== selectedCategory.type) return false;
      const effectiveCategoryId =
        tx.category_id && tx.category_id !== NIL_UUID
          ? tx.category_id
          : tx.category?.id || NIL_UUID;
      return effectiveCategoryId === selectedCategory.category_id;
    });
  }, [report.transactions, selectedCategory]);

  const periodTransactions = report.transactions;
  const detailLink = groupHref ?? "/dashboard/transactions";

  return (
    <div className="space-y-4 sm:space-y-6">
      <CategoryTransactionsDialog
        key={
          selectedCategory
            ? `${selectedCategory.type}:${selectedCategory.category_id}`
            : "closed"
        }
        open={
          Boolean(selectedCategory) &&
          !editingTransaction &&
          !deletingTransaction
        }
        onClose={() => setSelectedCategoryKey(null)}
        category={selectedCategory}
        transactions={selectedCategoryTransactions}
        currency={currency}
        periodLabel={periodLabel}
        memberNameById={memberNameById}
        detailLink={detailLink}
        onEdit={(tx) => setEditingTransaction(tx)}
        onDelete={(tx) => setDeletingTransaction(tx)}
        isActionDisabled={isRefreshing || isDeletingTransaction}
      />
      <EditTransaction
        open={Boolean(editingTransaction)}
        transaction={editingTransaction}
        onClose={() => setEditingTransaction(null)}
        onSubmit={() => {
          void onTransactionMutated?.();
        }}
        isGroupAdmin={isGroupAdmin}
      />
      <DialogDelete
        open={Boolean(deletingTransaction)}
        title="Hapus Transaksi"
        description={
          deletingTransaction
            ? `Apakah Anda yakin ingin menghapus transaksi "${
                deletingTransaction.title ||
                deletingTransaction.description ||
                "ini"
              }"? Tindakan ini tidak dapat dibatalkan.`
            : "Apakah Anda yakin ingin menghapus transaksi ini? Tindakan ini tidak dapat dibatalkan."
        }
        onClose={() => {
          if (!isDeletingTransaction) setDeletingTransaction(null);
        }}
        onDelete={() => void handleConfirmDeleteTransaction()}
        isLoading={isDeletingTransaction}
      />
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <TitleCard
          title={isGroupReport ? "Saldo Rekening Grup" : "Saldo Pribadi"}
          total={summary.total_balance}
          icon={<Wallet className="h-5 w-5 opacity-80" />}
          variant="primary"
          currency={currency}
          subtitle={`${summary.account_count} rekening`}
          compactMobile
          className="col-span-2 lg:col-span-1"
        />

        <TitleCard
          title="Total Pemasukan"
          total={summary.total_income}
          icon={<TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
          variant="income"
          currency={currency}
          subtitle={periodLabel}
          compactMobile
        />

        <TitleCard
          title="Total Pengeluaran"
          total={summary.total_expense}
          icon={<TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />}
          variant="expense"
          currency={currency}
          subtitle={periodLabel}
          compactMobile
        />

        <div className="col-span-2 rounded-xl border border-border bg-card p-3.5 shadow-sm sm:p-6 lg:col-span-1">
          <div className="mb-1.5 flex items-center justify-between gap-1.5 sm:mb-2">
            <span className="truncate text-xs text-muted-foreground sm:text-sm">
              Arus Kas Bersih
            </span>
            <PiggyBank
              className={`h-4 w-4 shrink-0 sm:h-5 sm:w-5 ${
                isNetPositive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
              }`}
            />
          </div>
          <p
            className={`truncate text-lg font-semibold tabular-nums sm:text-3xl ${
              isNetPositive
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            }`}
          >
            {isNetPositive ? "+" : "-"}
            {formatMoney(Math.abs(summary.net_cashflow), currency)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {summary.total_income > 0
              ? `Rasio tabungan ${summary.saving_rate}% • ${summary.transaction_count} transaksi`
              : `${summary.transaction_count} transaksi`}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <MonthlyFinanceChart
          data={monthlyData}
          title={
            isGroupReport
              ? "Tren Arus Kas Grup (6 Bulan)"
              : "Tren Arus Kas Pribadi (6 Bulan)"
          }
          height={240}
        />

        <CategoryExpenseChart
          data={expensePieData}
          title={
            isGroupReport
              ? "Distribusi Pengeluaran Grup"
              : "Distribusi Pengeluaran Pribadi"
          }
          height={240}
          currency={currency}
          emptyTitle="Belum ada pengeluaran pada periode ini"
          emptyDescription="Proporsi kategori pengeluaran akan muncul otomatis saat ada transaksi."
        />
      </div>

      {/* Category Breakdown & Accounts */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="gap-4 py-4 shadow-sm sm:gap-5 sm:py-6">
          <CardHeader className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <CardTitle className="text-base sm:text-lg">
              Rincian per Kategori
            </CardTitle>
            <div className="grid w-full grid-cols-2 gap-1 rounded-lg bg-muted/60 p-1 sm:inline-flex sm:w-auto">
              <Button
                type="button"
                size="sm"
                variant={categoryTab === "expense" ? "default" : "ghost"}
                onClick={() => setCategoryTab("expense")}
                className="h-8 px-3 text-xs"
              >
                Pengeluaran ({report.expense_by_category.length})
              </Button>
              <Button
                type="button"
                size="sm"
                variant={categoryTab === "income" ? "default" : "ghost"}
                onClick={() => setCategoryTab("income")}
                className="h-8 px-3 text-xs"
              >
                Pemasukan ({report.income_by_category.length})
              </Button>
            </div>
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            {activeCategories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
                Belum ada{" "}
                {categoryTab === "expense" ? "pengeluaran" : "pemasukan"} pada
                periode {periodLabel}
              </div>
            ) : (
              <ScrollArea className="w-full [&_[data-slot=scroll-area-viewport]]:max-h-[420px] [&_[data-slot=scroll-area-viewport]>div]:!block">
                <div className="space-y-3 py-0.5 pr-3">
                  {activeCategories.map((cat) => (
                    <button
                      key={cat.category_id}
                      type="button"
                      onClick={() =>
                        setSelectedCategoryKey({
                          categoryId: cat.category_id,
                          type: cat.type,
                        })
                      }
                      className="group w-full cursor-pointer space-y-2 rounded-xl border border-border/70 p-3 text-left transition hover:border-emerald-500/40 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <CategoryIcon
                            iconName={cat.icon}
                            color={cat.color}
                            size={18}
                            showBackground
                            className="shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {cat.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {cat.transaction_count} transaksi • {cat.percentage}%
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span
                            className={`text-sm font-semibold tabular-nums ${
                              categoryTab === "income"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-red-600 dark:text-red-400"
                            }`}
                          >
                            {formatMoney(cat.amount, currency)}
                          </span>
                          <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="category-adaptive h-full rounded-full transition-all"
                          style={{
                            ...getAdaptiveCategoryColorVars(cat.color || "#10b981"),
                            width: `${Math.min(Math.max(cat.percentage, 2), 100)}%`,
                            backgroundColor: "var(--category-color)",
                          }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        <Card className="gap-4 py-4 shadow-sm sm:gap-5 sm:py-6">
          <CardHeader className="px-4 sm:px-6">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <CreditCard className="h-4 w-4 text-emerald-600" />
              {isGroupReport ? "Ringkasan Rekening Grup" : "Ringkasan Rekening"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 px-4 sm:px-6">
            {report.accounts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
                Belum ada rekening terdaftar
              </div>
            ) : (
              report.accounts.map((acc) => {
                const style =
                  accountTypeStyles[acc.type as AccountType] ??
                  accountTypeStyles.bank;
                const Icon = style.icon;
                return (
                  <div
                    key={acc.id}
                    className="rounded-xl border border-border/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className={`shrink-0 rounded-lg p-2 ${style.color}`}
                        >
                          <Icon className="h-4 w-4 text-white" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {acc.name}
                          </p>
                          <p className="text-xs uppercase text-muted-foreground">
                            {acc.type}
                          </p>
                        </div>
                      </div>
                      <p className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                        {formatMoney(acc.balance, acc.currency)}
                      </p>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-border/60 pt-2 text-xs">
                      <div className="flex items-center justify-between rounded-md bg-emerald-500/5 px-2 py-1">
                        <span className="text-muted-foreground">Masuk</span>
                        <span className="font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                          +{formatMoney(acc.income, acc.currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-md bg-red-500/5 px-2 py-1">
                        <span className="text-muted-foreground">Keluar</span>
                        <span className="font-medium tabular-nums text-red-600 dark:text-red-400">
                          -{formatMoney(acc.expense, acc.currency)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Group Member Breakdown */}
      {isGroupReport && memberBreakdown.length > 0 && (
        <Card className="gap-4 py-4 shadow-sm sm:gap-5 sm:py-6">
          <CardHeader className="px-4 sm:px-6">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Users className="h-4 w-4 text-emerald-600" />
              Kontribusi per Anggota ({memberBreakdown.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {memberBreakdown.map((member) => {
                const isMemberNetPositive = member.net_contribution >= 0;
                return (
                  <div
                    key={member.user_id}
                    className="rounded-xl border border-border/70 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {member.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {member.transaction_count} transaksi
                          </p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="shrink-0 text-[11px]">
                        {ROLE_LABELS[member.role] ?? member.role}
                      </Badge>
                    </div>
                    <div className="mt-3 space-y-1.5 border-t border-border/60 pt-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Pemasukan</span>
                        <span className="font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                          +{formatMoney(member.total_income, currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          Pengeluaran
                        </span>
                        <span className="font-medium tabular-nums text-red-600 dark:text-red-400">
                          -{formatMoney(member.total_expense, currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-border/50 pt-1.5">
                        <span className="font-medium text-foreground">
                          Selisih
                        </span>
                        <span
                          className={`font-semibold tabular-nums ${
                            isMemberNetPositive
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-red-600 dark:text-red-400"
                          }`}
                        >
                          {isMemberNetPositive ? "+" : "-"}
                          {formatMoney(
                            Math.abs(member.net_contribution),
                            currency
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Period Transactions List */}
      <Card className="gap-4 py-4 shadow-sm sm:gap-5 sm:py-6">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 sm:px-6">
          <div>
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <ArrowUpDown className="h-4 w-4 text-emerald-600" />
              Transaksi Periode Ini ({report.transactions.length})
            </CardTitle>
          </div>
          <Link
            href={detailLink}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 sm:text-sm"
          >
            Lihat semua
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="px-4 sm:px-6">
          {periodTransactions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
              Tidak ada transaksi pada periode {periodLabel}
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <ScrollArea className="w-full md:hidden [&_[data-slot=scroll-area-viewport]]:max-h-[420px] [&_[data-slot=scroll-area-viewport]>div]:!block">
                <div className="space-y-2.5 pr-3">
                  {periodTransactions.map((tx) => {
                    const isIncome = tx.type === "income";
                    const accName = tx.transaction_lines?.[0]?.account_name;
                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <CategoryIcon
                            iconName={tx.category?.icon}
                            color={tx.category?.color}
                            size={18}
                            showBackground
                            className="shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-medium text-foreground">
                                {tx.title || tx.description || "-"}
                              </p>
                              {tx.is_transfer && (
                                <Badge
                                  variant="outline"
                                  className="shrink-0 px-1.5 py-0 text-[10px]"
                                >
                                  Transfer
                                </Badge>
                              )}
                            </div>
                            <p className="truncate text-xs text-muted-foreground">
                              {[tx.date, tx.category?.name, accName]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-sm font-semibold tabular-nums ${
                            tx.is_transfer
                              ? "text-muted-foreground"
                              : isIncome
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-red-600 dark:text-red-400"
                          }`}
                        >
                          {isIncome ? "+" : "-"}
                          {formatMoney(Math.abs(tx.total_amount ?? 0), currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>

              {/* Desktop Table */}
              <ScrollArea className="hidden w-full md:block [&_[data-slot=scroll-area-viewport]]:max-h-[420px] [&_[data-slot=scroll-area-viewport]>div]:!block [&_[data-slot=table-container]]:overflow-visible">
                <div className="pr-3">
                  <Table>
                    <TableHeader className="sticky top-0 z-10 bg-card">
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableHead>Tanggal</TableHead>
                        <TableHead>Deskripsi</TableHead>
                        <TableHead>Kategori</TableHead>
                        <TableHead>Rekening</TableHead>
                        <TableHead className="text-right">Nominal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {periodTransactions.map((tx) => {
                        const isIncome = tx.type === "income";
                        return (
                          <TableRow key={tx.id}>
                            <TableCell className="whitespace-nowrap text-sm text-muted-foreground tabular-nums">
                              {tx.date}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2.5">
                                <CategoryIcon
                                  iconName={tx.category?.icon}
                                  color={tx.category?.color}
                                  size={18}
                                  showBackground
                                  className="shrink-0"
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <p className="truncate text-sm font-medium text-foreground">
                                      {tx.title || "-"}
                                    </p>
                                    {tx.is_transfer && (
                                      <Badge
                                        variant="outline"
                                        className="text-[10px]"
                                      >
                                        Transfer
                                      </Badge>
                                    )}
                                  </div>
                                  {tx.description && (
                                    <p className="truncate text-xs text-muted-foreground">
                                      {tx.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                                {tx.category?.name || "-"}
                              </span>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {tx.transaction_lines?.[0]?.account_name || "-"}
                            </TableCell>
                            <TableCell className="text-right font-semibold tabular-nums">
                              <span
                                className={
                                  tx.is_transfer
                                    ? "text-muted-foreground"
                                    : isIncome
                                    ? "text-emerald-600 dark:text-emerald-400"
                                    : "text-red-600 dark:text-red-400"
                                }
                              >
                                {isIncome ? "+" : "-"}
                                {formatMoney(
                                  Math.abs(tx.total_amount ?? 0),
                                  currency
                                )}
                              </span>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
