import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const BAR_HEIGHT_PAIRS: Array<[string, string]> = [
  ["h-3/5", "h-2/5"],
  ["h-4/5", "h-3/5"],
  ["h-1/2", "h-1/3"],
  ["h-5/6", "h-1/2"],
  ["h-3/4", "h-2/5"],
  ["h-2/3", "h-1/2"],
];

function ReportKpiCardSkeleton({
  primary = false,
  className = "",
}: {
  primary?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl p-3.5 shadow-sm sm:p-6 ${
        primary
          ? "bg-gradient-to-br from-emerald-600 to-emerald-700"
          : "border border-border bg-card"
      } ${className}`}
    >
      <div className="mb-1.5 flex items-center justify-between gap-1.5 sm:mb-2">
        <Skeleton
          className={
            primary
              ? "h-3.5 w-24 bg-white/25 sm:h-4 sm:w-28"
              : "h-3.5 w-24 sm:h-4 sm:w-28"
          }
        />
        <Skeleton
          className={
            primary
              ? "h-4 w-4 rounded bg-white/25 sm:h-5 sm:w-5"
              : "h-4 w-4 rounded sm:h-5 sm:w-5"
          }
        />
      </div>
      <Skeleton
        className={
          primary
            ? "h-6 w-36 bg-white/25 sm:h-8 sm:w-44"
            : "h-6 w-28 sm:h-8 sm:w-40"
        }
      />
      <Skeleton
        className={
          primary
            ? "mt-1.5 h-3 w-20 bg-white/25 sm:mt-2"
            : "mt-1.5 h-3 w-24 sm:mt-2"
        }
      />
    </div>
  );
}

/** Detailed loading skeleton matching ReportBreakdownSection (KPI cards, charts, category & account cards, transactions). */
export function ReportContentSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Scope Switcher / Section Title */}
      <div className="grid w-full grid-cols-2 gap-1.5 rounded-xl border border-border bg-muted/50 p-1 sm:inline-flex sm:w-auto">
        <Skeleton className="h-9 w-full rounded-lg sm:w-28" />
        <Skeleton className="h-9 w-full rounded-lg sm:w-28" />
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <ReportKpiCardSkeleton primary className="col-span-2 lg:col-span-1" />
        <ReportKpiCardSkeleton />
        <ReportKpiCardSkeleton />
        <ReportKpiCardSkeleton className="col-span-2 lg:col-span-1" />
      </div>

      {/* Charts: Monthly Trend Bar Chart + Expense Distribution Pie Chart */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
          <Skeleton className="mb-3 h-5 w-48 sm:mb-4 sm:h-6 sm:w-56" />
          <div className="h-60 sm:h-[300px]">
            <div className="flex h-full flex-col justify-end gap-3 pt-4">
              <div className="flex flex-1 items-end gap-3 px-2 sm:gap-4">
                {BAR_HEIGHT_PAIRS.map(([incomeH, expenseH], idx) => (
                  <div
                    key={idx}
                    className="flex h-full flex-1 items-end gap-1.5"
                  >
                    <Skeleton className={`w-full rounded-t ${incomeH}`} />
                    <Skeleton className={`w-full rounded-t ${expenseH}`} />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 px-2">
                {BAR_HEIGHT_PAIRS.map((_, idx) => (
                  <Skeleton key={idx} className="h-3 flex-1 max-w-10" />
                ))}
              </div>
              <div className="flex items-center justify-center gap-4 pt-1">
                <div className="flex items-center gap-1.5">
                  <Skeleton className="h-2.5 w-2.5 rounded-xs" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <div className="flex items-center gap-1.5">
                  <Skeleton className="h-2.5 w-2.5 rounded-xs" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-6">
          <Skeleton className="mb-3 h-5 w-48 sm:mb-4 sm:h-6 sm:w-56" />
          <div className="flex h-60 items-center justify-center sm:h-[300px]">
            <Skeleton className="h-44 w-44 rounded-full" />
          </div>
        </div>
      </div>

      {/* Category Breakdown & Accounts Summary */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="gap-4 py-4 shadow-sm sm:gap-5 sm:py-6">
          <CardHeader className="flex flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <Skeleton className="h-5 w-40 sm:h-6" />
            <div className="grid w-full grid-cols-2 gap-1 rounded-lg bg-muted/60 p-1 sm:inline-flex sm:w-auto">
              <Skeleton className="h-8 w-full rounded-md sm:w-28" />
              <Skeleton className="h-8 w-full rounded-md sm:w-28" />
            </div>
          </CardHeader>
          <CardContent className="space-y-3 px-4 sm:px-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-xl border border-border/70 p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-32 max-w-full" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-4 w-4 rounded" />
                  </div>
                </div>
                <Skeleton className="h-1.5 w-full rounded-full" />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="gap-4 py-4 shadow-sm sm:gap-5 sm:py-6">
          <CardHeader className="px-4 sm:px-6">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded" />
              <Skeleton className="h-5 w-40 sm:h-6" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 px-4 sm:px-6">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-border/70 p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-12" />
                    </div>
                  </div>
                  <Skeleton className="h-4 w-24 shrink-0" />
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-border/60 pt-2">
                  <Skeleton className="h-7 w-full rounded-md" />
                  <Skeleton className="h-7 w-full rounded-md" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Period Transactions */}
      <Card className="gap-4 py-4 shadow-sm sm:gap-5 sm:py-6">
        <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-5 w-48 sm:h-6" />
          </div>
          <Skeleton className="h-4 w-20" />
        </CardHeader>
        <CardContent className="px-4 sm:px-6">
          {/* Mobile Transaction Cards */}
          <div className="space-y-2.5 md:hidden">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/70 p-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-3/4 max-w-40" />
                    <Skeleton className="h-3 w-4/5 max-w-48" />
                  </div>
                </div>
                <Skeleton className="h-4 w-20 shrink-0" />
              </div>
            ))}
          </div>

          {/* Desktop Transaction Table */}
          <div className="hidden overflow-x-auto md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Deskripsi</TableHead>
                  <TableHead>Kategori</TableHead>
                  <TableHead>Rekening</TableHead>
                  <TableHead className="text-right">Nominal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 5 }).map((_, idx) => (
                  <TableRow key={idx}>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                        <div className="space-y-1.5">
                          <Skeleton className="h-4 w-36" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-5 w-20 rounded-full" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell className="text-right">
                      <Skeleton className="ml-auto h-4 w-24" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/** Full-page loading skeleton including the period filter bar and report content. */
export function ReportsPageSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <Card className="py-4 shadow-sm">
        <CardContent className="px-4 sm:px-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Skeleton
                  key={idx}
                  className="h-9 w-full rounded-md sm:w-24"
                />
              ))}
              <Skeleton className="h-9 w-full rounded-md sm:hidden" />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 lg:justify-end lg:border-t-0 lg:pt-0">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="hidden h-9 w-28 rounded-md sm:block" />
            </div>
          </div>
        </CardContent>
      </Card>

      <ReportContentSkeleton />
    </div>
  );
}
