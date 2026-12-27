import { ArrowUpDown, TrendingDown, TrendingUp } from "lucide-react";
import TitleCard from "@/components/dashboard/TitleCard";

type Props = {
  totalCount?: number;
  totalIncome?: number;
  totalExpense?: number;
  periodLabel?: string | null;
  isLoading?: boolean;
};

export default function HeaderCards({
  totalCount = 0,
  totalIncome = 0,
  totalExpense = 0,
  periodLabel,
  isLoading = false,
}: Props) {
  const periodSubtitle = periodLabel || "Bulan ini";

  return (
    <div className="hidden gap-4 sm:gap-6 md:grid md:grid-cols-2 lg:grid-cols-3">
      <TitleCard
        title="Total Transaksi"
        total={totalCount}
        format="number"
        icon={<ArrowUpDown className="h-5 w-5 opacity-75" />}
        variant="primary"
        subtitle={periodSubtitle}
        isLoading={isLoading}
      />

      <TitleCard
        title="Total Pemasukan"
        total={totalIncome}
        icon={
          <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
        }
        variant="income"
        subtitle={periodSubtitle}
        isLoading={isLoading}
      />

      <TitleCard
        title="Total Pengeluaran"
        total={totalExpense}
        icon={
          <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />
        }
        variant="expense"
        subtitle={periodSubtitle}
        isLoading={isLoading}
      />
    </div>
  );
}
