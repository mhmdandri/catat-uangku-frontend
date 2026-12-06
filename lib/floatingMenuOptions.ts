import { ArrowRightLeft, TrendingDown, TrendingUp } from "lucide-react";
import type { FloatingActionMenuOption } from "@/components/ui/FloatingActionMenu";

type TransactionMenuHandlers = {
  onTransfer: () => void;
  onIncome: () => void;
  onExpense: () => void;
};

/** Builds the standard floating sub-menu options for Transfer, Pemasukan, and Pengeluaran. */
export function getTransactionFloatingOptions({
  onTransfer,
  onIncome,
  onExpense,
}: TransactionMenuHandlers): FloatingActionMenuOption[] {
  return [
    {
      id: "transfer",
      label: "Transfer",
      icon: ArrowRightLeft,
      badgeClass: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
      onSelect: onTransfer,
    },
    {
      id: "income",
      label: "Pemasukan",
      icon: TrendingUp,
      badgeClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
      onSelect: onIncome,
    },
    {
      id: "expense",
      label: "Pengeluaran",
      icon: TrendingDown,
      badgeClass: "bg-red-500/15 text-red-600 dark:text-red-400",
      onSelect: onExpense,
    },
  ];
}
