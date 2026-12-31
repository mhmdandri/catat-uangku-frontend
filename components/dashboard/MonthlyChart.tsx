"use client";
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/accountHelpers";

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

  const hasActivity = data.some((d) => d.income > 0 || d.expense > 0);

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <h3 className="mb-4 text-base text-foreground sm:text-lg">{title}</h3>

      {isLoading ? (
        <div className="flex h-[220px] flex-col justify-end gap-3 pt-4 sm:h-[240px]">
          <div className="flex flex-1 items-end gap-4 px-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex h-full flex-1 items-end gap-1.5">
                <Skeleton className="h-3/5 w-full rounded-t-lg" />
                <Skeleton className="h-2/5 w-full rounded-t-lg" />
              </div>
            ))}
          </div>
          <Skeleton className="h-4 w-full" />
        </div>
      ) : !hasActivity ? (
        <div className="flex h-[220px] flex-col items-center justify-center text-center text-muted-foreground sm:h-[240px]">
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
        <>
          <div
            className="h-[220px] w-full min-w-0 sm:h-[240px]"
            style={{ minHeight: 220 }}
          >
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              initialDimension={{ width: 320, height: 240 }}
            >
              <BarChart
                data={data}
                margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
                barGap={4}
                barCategoryGap="24%"
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tickMargin={10}
                  tick={axisStyle}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                  width={48}
                  tick={axisStyle}
                  tickFormatter={(value) =>
                    formatCompactAxis(Number(value ?? 0))
                  }
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const findValue = (key: string) =>
                      Number(
                        payload.find((item) => item.dataKey === key)?.value ??
                          0
                      );
                    const income = findValue("income");
                    const expense = findValue("expense");
                    const net = income - expense;
                    return (
                      <div className="min-w-[190px] rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg">
                        <p className="font-medium text-foreground">{label}</p>
                        <div className="mt-1.5 space-y-1">
                          <div className="flex items-center justify-between gap-4">
                            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                              <span className="h-2 w-2 rounded-full bg-emerald-500" />
                              Pemasukan
                            </span>
                            <span className="font-medium tabular-nums text-foreground">
                              {formatMoney(income, "IDR")}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                              <span className="h-2 w-2 rounded-full bg-red-500" />
                              Pengeluaran
                            </span>
                            <span className="font-medium tabular-nums text-foreground">
                              {formatMoney(expense, "IDR")}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4 border-t border-border pt-1">
                            <span className="text-muted-foreground">
                              Selisih
                            </span>
                            <span
                              className={`font-semibold tabular-nums ${
                                net >= 0 ? "text-emerald-500" : "text-red-500"
                              }`}
                            >
                              {formatMoney(net, "IDR")}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="income"
                  name="Pemasukan"
                  fill="#10b981"
                  radius={[5, 5, 2, 2]}
                  maxBarSize={22}
                />
                <Bar
                  dataKey="expense"
                  name="Pengeluaran"
                  fill="#ef4444"
                  radius={[5, 5, 2, 2]}
                  maxBarSize={22}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center justify-center gap-5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Pemasukan
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              Pengeluaran
            </span>
          </div>
        </>
      )}
    </div>
  );
}
