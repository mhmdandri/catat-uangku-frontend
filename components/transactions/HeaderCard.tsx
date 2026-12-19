import { ArrowUpDown, TrendingDown, TrendingUp } from "lucide-react";
import TitleCard from "@/components/dashboard/TitleCard";

type Props = {
  totalCount?: number;
  totalIncome?: number;
  totalExpense?: number;
  isLoading?: boolean;
};

export default function HeaderCards({
  totalCount = 0,
  totalIncome = 0,
  totalExpense = 0,
  isLoading = false,
}: Props) {
  return (
    <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      <TitleCard
        title="Total Transaksi"
        total={totalCount}
        format="number"
        icon={<ArrowUpDown className="h-5 w-5 opacity-75" />}
        variant="primary"
        subtitle="Semua waktu"
        isLoading={isLoading}
      />

      <TitleCard
        title="Total Pemasukan"
        total={totalIncome}
        icon={
          <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
        }
        variant="income"
        subtitle="Bulan ini"
        isLoading={isLoading}
      />

      <TitleCard
        title="Total Pengeluaran"
        total={totalExpense}
        icon={
          <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />
        }
        variant="expense"
        subtitle="Bulan ini"
        isLoading={isLoading}
      />
    </div>
  );
}
