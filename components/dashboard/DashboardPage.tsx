"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { TrendingUp, TrendingDown, Wallet } from "lucide-react";
import TitleCard from "@/components/dashboard/TitleCard";
import { MonthlyFinanceChart } from "@/components/dashboard/MonthlyChart";
import {
  CategoryExpenseChart,
  toCategoryExpenseChartData,
} from "@/components/dashboard/CategoryChart";
import { RecentTransactionsCard } from "@/components/dashboard/RecentTrxCard";
import { AccountOverviewCard } from "@/components/dashboard/AccountOverviewCard";
import { CashflowSummaryCard } from "@/components/dashboard/CashflowSummaryCard";
import AddTransaction from "@/components/transactions/AddTransaction";
import TransferForm from "@/components/transactions/TransferForm";
import { useModalStore } from "@/store/useModalStore";
import { useBuddyStore } from "@/store/useBuddyStore";
import { useDataSyncStore } from "@/store/useDataSyncStore";
import { computeBuddyMood } from "@/lib/types/buddy";
import { useUser } from "@/components/providers/UserProvider";
import { get } from "@/lib/axios";
import { Button } from "@/components/ui/button";
import type {
  DashboardSummaryData,
  DashboardSummaryResponse,
} from "@/lib/types/dashboard";

const EMPTY_CURRENT_MONTH = {
  total_income: 0,
  total_expense: 0,
  net_cashflow: 0,
  transaction_count: 0,
};

export default function DashboardPage() {
  const { isOpen, closeModal } = useModalStore();
  const { user, isLoading: isUserLoading } = useUser();
  const userId = user?.data?.id;

  const [summary, setSummary] = useState<DashboardSummaryData | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchDashboardSummary = useCallback(async () => {
    if (!userId) {
      if (!isUserLoading) {
        setIsSummaryLoading(false);
      }
      return;
    }

    setIsSummaryLoading(true);
    setFetchError(null);
    try {
      const res = await get<DashboardSummaryResponse>(
        "/dashboard/summary?months=6"
      );
      const data = res.data ?? null;
      setSummary(data);
      if (data) {
        const cm = data.current_month ?? EMPTY_CURRENT_MONTH;
        const primarySummary =
          data.accounts_summary?.find((s) => s.currency === "IDR") ??
          data.accounts_summary?.[0];
        const snapshot = computeBuddyMood({
          totalIncome: cm.total_income,
          totalExpense: cm.total_expense,
          transactionCount: cm.transaction_count,
          accountCount: data.accounts?.length ?? 0,
          totalBalance: primarySummary?.totalBalance ?? 0,
          topCategoryName: data.expense_by_category?.[0]?.name,
        });
        useBuddyStore.getState().setMoodSnapshot(snapshot);
      }
    } catch {
      setFetchError("Gagal memuat ringkasan dashboard");
    } finally {
      setIsSummaryLoading(false);
    }
  }, [isUserLoading, userId]);

  const dataVersion = useDataSyncStore((s) => s.dataVersion);

  if (!isUserLoading && !userId && isSummaryLoading) {
    setIsSummaryLoading(false);
  }

  useEffect(() => {
    if (isUserLoading || !userId) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void fetchDashboardSummary();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fetchDashboardSummary, isUserLoading, userId, dataVersion]);

  const isLoading = isUserLoading || (isSummaryLoading && !summary);

  const primaryAccountSummary = summary?.accounts_summary?.[0];
  const totalBalance = primaryAccountSummary?.totalBalance ?? 0;
  const primaryCurrency = primaryAccountSummary?.currency || "IDR";
  const extraCurrencies = Math.max(
    (summary?.accounts_summary?.length ?? 0) - 1,
    0
  );
  const balanceSubtitle =
    extraCurrencies > 0
      ? `${primaryCurrency} • +${extraCurrencies} mata uang lain`
      : summary?.accounts?.length
      ? `${summary.accounts.length} rekening`
      : "Belum ada rekening";

  const currentMonth = summary?.current_month ?? EMPTY_CURRENT_MONTH;
  const activePeriod = summary?.period;

  const balanceCards: Array<{
    title: string;
    total: number;
    icon: React.ReactNode;
    variant: "primary" | "income" | "expense";
    currency?: string;
    subtitle?: string;
  }> = [
    {
      title: "Saldo Total",
      total: totalBalance,
      icon: <Wallet className="h-5 w-5 opacity-75" />,
      variant: "primary",
      currency: primaryCurrency,
      subtitle: balanceSubtitle,
    },
    {
      title: "Pemasukan",
      total: currentMonth.total_income,
      icon: (
        <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
      ),
      variant: "income",
      currency: primaryCurrency,
      subtitle: activePeriod?.label,
    },
    {
      title: "Pengeluaran",
      total: currentMonth.total_expense,
      icon: <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />,
      variant: "expense",
      currency: primaryCurrency,
      subtitle: activePeriod?.label,
    },
  ];

  const monthlyData = useMemo(
    () =>
      (summary?.monthly_cashflow ?? []).map((item) => ({
        month: item.label,
        income: item.income,
        expense: item.expense,
      })),
    [summary?.monthly_cashflow]
  );

  const categoryExpenses = useMemo(
    () => toCategoryExpenseChartData(summary?.expense_by_category),
    [summary?.expense_by_category]
  );

  const recentTransactions = summary?.recent_transactions ?? [];
  const accounts = summary?.accounts ?? [];
  const topCategory = summary?.expense_by_category?.[0];

  return (
    <>
      <AddTransaction
        open={isOpen("transaction")}
        onClose={() => closeModal("transaction")}
        onSubmit={() => {
          void fetchDashboardSummary();
        }}
        scope="personal"
      />
      <TransferForm
        isOpen={isOpen("transfer")}
        onClose={() => closeModal("transfer")}
        onSuccess={() => {
          void fetchDashboardSummary();
        }}
      />

      {fetchError && !isLoading && (
        <div className="mb-4 sm:mb-6 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between">
          <p>{fetchError}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void fetchDashboardSummary()}
          >
            Coba lagi
          </Button>
        </div>
      )}

      <div className="mb-4 sm:mb-6 grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {balanceCards.map((card) => (
          <TitleCard
            key={card.title}
            total={card.total}
            title={card.title}
            icon={card.icon}
            variant={card.variant}
            currency={card.currency}
            subtitle={card.subtitle}
            isLoading={isLoading}
          />
        ))}
      </div>

      <div className="mb-4 sm:mb-6 grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
        <MonthlyFinanceChart
          data={monthlyData}
          height={240}
          isLoading={isLoading}
        />
        <CategoryExpenseChart
          data={categoryExpenses}
          height={240}
          isLoading={isLoading}
        />
      </div>

      <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-3">
        <RecentTransactionsCard
          transactions={recentTransactions}
          isLoading={isLoading}
        />
        <div className="space-y-4 sm:space-y-6 lg:col-span-1">
          <AccountOverviewCard accounts={accounts} isLoading={isLoading} />
          <CashflowSummaryCard
            currentMonth={currentMonth}
            topCategory={topCategory}
            currency={primaryCurrency}
            isLoading={isLoading}
          />
        </div>
      </div>
    </>
  );
}
