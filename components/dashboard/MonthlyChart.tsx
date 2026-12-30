"use client";
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

type MonthlyPoint = {
  month: string;
  income: number;
  expense: number;
};

interface MonthlyFinanceChartProps {
  data: MonthlyPoint[];
  title?: string;
  height?: number;
  isLoading?: boolean;
}

function formatCompactAxis(value: number) {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(abs % 1_000_000_000 === 0 ? 0 : 1)}M`;
  }
  if (abs >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(abs % 1_000_000 === 0 ? 0 : 1)}jt`;
  }
  if (abs >= 1_000) {
    return `${(value / 1_000).toFixed(0)}rb`;
  }
  return `${value}`;
}

export function MonthlyFinanceChart({
  data,
  title = "Grafik Keuangan Bulanan",
  isLoading = false,
}: MonthlyFinanceChartProps) {
  const axisStyle = { fill: "var(--muted-foreground)", fontSize: 12 };
  const tooltipStyle = {
    backgroundColor: "var(--card)",
    borderColor: "var(--border)",
    color: "var(--foreground)",
  };

  const hasActivity = data.some((d) => d.income > 0 || d.expense > 0);

  return (
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
      <h3 className="mb-3 sm:mb-4 text-base sm:text-lg text-foreground">
        {title}
      </h3>
      <div className="h-60 w-full min-w-0 sm:h-[300px]">
        {isLoading ? (
          <div className="flex h-full flex-col justify-end gap-3 pt-4">
            <div className="flex flex-1 items-end gap-4 px-2">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="flex flex-1 items-end gap-1.5 h-full">
                  <Skeleton className="w-full h-3/5 rounded-t" />
                  <Skeleton className="w-full h-2/5 rounded-t" />
                </div>
              ))}
            </div>
            <Skeleton className="h-4 w-full" />
          </div>
        ) : !hasActivity ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-muted-foreground">
            <BarChart3 className="mb-2 h-10 w-10 opacity-40" />
            <p className="text-sm font-medium text-foreground">
              Belum ada aktivitas keuangan
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Grafik pemasukan &amp; pengeluaran 6 bulan terakhir akan tampil di
              sini.
            </p>
          </div>
        ) : (
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 320, height: 240 }}
          >
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <XAxis dataKey="month" tick={axisStyle} />
              <YAxis
                tick={axisStyle}
                width={52}
                tickFormatter={(value) => formatCompactAxis(Number(value ?? 0))}
              />
              <Tooltip
                cursor={{ fill: "rgba(148, 163, 184, 0.12)" }}
                contentStyle={tooltipStyle}
                labelStyle={{ color: "var(--foreground)" }}
                itemStyle={{ color: "var(--foreground)" }}
                formatter={(value) =>
                  `Rp ${Number(value ?? 0).toLocaleString("id-ID")}`
                }
              />
              <Legend wrapperStyle={{ color: "var(--muted-foreground)" }} />
              <Bar dataKey="income" fill="#10b981" name="Pemasukan" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" fill="#ef4444" name="Pengeluaran" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
