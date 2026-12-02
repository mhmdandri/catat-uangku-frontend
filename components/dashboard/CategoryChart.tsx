"use client";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { PieChart as PieChartIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

type CategoryExpense = {
  name: string;
  value: number;
  color: string;
};

interface CategoryExpenseChartProps {
  data: CategoryExpense[];
  title?: string;
  height?: number;
  isLoading?: boolean;
}

export function CategoryExpenseChart({
  data,
  title = "Pengeluaran per Kategori",
  height = 300,
  isLoading = false,
}: CategoryExpenseChartProps) {
  const tooltipStyle = {
    backgroundColor: "var(--card)",
    borderColor: "var(--border)",
    color: "var(--foreground)",
  };

  const hasData = data.length > 0 && data.some((d) => d.value > 0);

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
      <h3 className="mb-3 sm:mb-4 text-base sm:text-lg text-foreground">
        {title}
      </h3>

      <div className="h-60 sm:h-[300px]">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <Skeleton className="h-44 w-44 rounded-full" />
          </div>
        ) : !hasData ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground">
            <PieChartIcon className="mb-2 h-10 w-10 opacity-40" />
            <p className="text-sm font-medium text-foreground">
              Belum ada pengeluaran bulan ini
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Proporsi pengeluaran berdasarkan kategori akan muncul otomatis.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={height}>
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
                }
                outerRadius={90}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={{ color: "var(--foreground)" }}
                itemStyle={{ color: "var(--foreground)" }}
                formatter={(value) =>
                  `Rp ${Number(value ?? 0).toLocaleString("id-ID")}`
                }
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
