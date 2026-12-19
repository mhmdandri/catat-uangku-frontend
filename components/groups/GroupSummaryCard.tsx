import { Users, ArrowUpDown } from "lucide-react";
import TitleCard from "@/components/dashboard/TitleCard";

type Props = {
  totalGroups: number;
  totalMembers: number;
  totalTransactions: number;
  isLoading?: boolean;
};

export default function GroupSummaryCards({
  totalGroups,
  totalMembers,
  totalTransactions,
  isLoading = false,
}: Props) {
  return (
    <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      <TitleCard
        title="Total Grup"
        total={totalGroups}
        format="number"
        icon={<Users className="h-5 w-5 opacity-75" />}
        variant="primary"
        subtitle="Grup aktif"
        isLoading={isLoading}
      />

      <TitleCard
        title="Total Anggota"
        total={totalMembers}
        format="number"
        icon={<Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />}
        variant="neutral"
        subtitle="Dari semua grup"
        isLoading={isLoading}
      />

      <TitleCard
        title="Transaksi Grup"
        total={totalTransactions}
        format="number"
        icon={
          <ArrowUpDown className="h-5 w-5 text-purple-600 dark:text-purple-400" />
        }
        variant="neutral"
        subtitle="Total transaksi"
        isLoading={isLoading}
      />
    </div>
  );
}
