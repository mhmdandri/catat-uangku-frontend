"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Calendar, Download, LoaderIcon, User, Users } from "lucide-react";
import { get } from "@/lib/axios";
import { useUser } from "@/components/providers/UserProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import TransactionDateFilterDialog from "@/components/transactions/TransactionDateFilterDialog";
import ReportBreakdownSection from "@/components/reports/ReportBreakdownSection";
import { formatMoney } from "@/lib/accountHelpers";
import { exportFinancialReportCsv } from "@/lib/reportExport";
import { toastSuccess } from "@/lib/toast";
import type {
  FinancialReportData,
  FinancialReportResponse,
} from "@/lib/types/report";

type PeriodPreset =
  | "this_month"
  | "last_month"
  | "last_3_months"
  | "this_year"
  | "custom";

type DateRange = {
  start?: string;
  end?: string;
};

const pad2 = (n: number) => String(n).padStart(2, "0");

const toDateInputValue = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

function buildPresetDateRange(
  preset: Exclude<PeriodPreset, "custom">,
): DateRange {
  const now = new Date();
  switch (preset) {
    case "this_month":
      return {};
    case "last_month": {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      return {
        start: toDateInputValue(start),
        end: toDateInputValue(end),
      };
    }
    case "last_3_months": {
      const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return {
        start: toDateInputValue(start),
        end: toDateInputValue(end),
      };
    }
    case "this_year": {
      const start = new Date(now.getFullYear(), 0, 1);
      const end = new Date(now.getFullYear(), 11, 31);
      return {
        start: toDateInputValue(start),
        end: toDateInputValue(end),
      };
    }
  }
}

const PRESET_OPTIONS: Array<{
  id: Exclude<PeriodPreset, "custom">;
  label: string;
}> = [
  { id: "this_month", label: "Bulan Ini" },
  { id: "last_month", label: "Bulan Lalu" },
  { id: "last_3_months", label: "3 Bulan" },
  { id: "this_year", label: "Tahun Ini" },
];

export default function ReportsPage() {
  const { user, isLoading: isUserLoading } = useUser();

  const [reportData, setReportData] = useState<FinancialReportData | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>("this_month");
  const [dateRange, setDateRange] = useState<DateRange>({});
  const [showDateModal, setShowDateModal] = useState(false);
  const [draftStartDate, setDraftStartDate] = useState("");
  const [draftEndDate, setDraftEndDate] = useState("");

  const [activeScope, setActiveScope] = useState<"personal" | "group">(
    "personal",
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const hasLoadedInitialRef = useRef(false);

  const fetchReport = useCallback(
    async (range: DateRange, initial = false) => {
      if (!user?.data?.id) {
        if (!isUserLoading) {
          setIsLoading(false);
        }
        return;
      }

      if (initial) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setFetchError(null);

      try {
        const params = new URLSearchParams();
        params.set("months", "6");
        if (range.start) params.set("start_date", range.start);
        if (range.end) params.set("end_date", range.end);

        const res = await get<FinancialReportResponse>(
          `/reports/financial?${params.toString()}`,
        );
        const data = res.data ?? null;
        setReportData(data);

        if (data) {
          const hasPersonal = Boolean(data.personal);
          const hasGroups = data.groups.length > 0;
          setActiveScope((prev) => {
            if (prev === "group" && !hasGroups) return "personal";
            if (prev === "personal" && !hasPersonal && hasGroups)
              return "group";
            return prev;
          });
          setSelectedGroupId((prev) => {
            if (!hasGroups) return null;
            if (prev && data.groups.some((g) => g.group_id === prev)) {
              return prev;
            }
            return data.groups[0].group_id;
          });
        }
      } catch {
        setFetchError("Gagal memuat laporan keuangan");
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [isUserLoading, user?.data?.id],
  );

  useEffect(() => {
    if (isUserLoading) return;
    if (!user?.data?.id) {
      setIsLoading(false);
      return;
    }
    if (hasLoadedInitialRef.current) return;
    hasLoadedInitialRef.current = true;
    void fetchReport({}, true);
  }, [fetchReport, isUserLoading, user?.data?.id]);

  const handleSelectPreset = (preset: Exclude<PeriodPreset, "custom">) => {
    const nextRange = buildPresetDateRange(preset);
    setPeriodPreset(preset);
    setDateRange(nextRange);
    void fetchReport(nextRange);
  };

  const handleOpenCustomDate = () => {
    setDraftStartDate(dateRange.start ?? reportData?.period.start_date ?? "");
    setDraftEndDate(dateRange.end ?? reportData?.period.end_date ?? "");
    setShowDateModal(true);
  };

  const isDateRangeInvalid =
    draftStartDate.length > 0 &&
    draftEndDate.length > 0 &&
    new Date(draftEndDate) < new Date(draftStartDate);

  const handleApplyCustomDate = () => {
    const nextRange: DateRange = {
      start: draftStartDate || undefined,
      end: draftEndDate || undefined,
    };
    setPeriodPreset(nextRange.start || nextRange.end ? "custom" : "this_month");
    setDateRange(nextRange);
    setShowDateModal(false);
    void fetchReport(nextRange);
  };

  const handleResetCustomDate = () => {
    setDraftStartDate("");
    setDraftEndDate("");
    setPeriodPreset("this_month");
    setDateRange({});
    setShowDateModal(false);
    void fetchReport({});
  };

  const hasPersonalReport = Boolean(reportData?.personal);
  const groupReports = useMemo(
    () => reportData?.groups ?? [],
    [reportData?.groups],
  );
  const hasGroupReports = groupReports.length > 0;
  const showDualScopeTabs = hasPersonalReport && hasGroupReports;

  const effectiveScope: "personal" | "group" = showDualScopeTabs
    ? activeScope
    : hasGroupReports && !hasPersonalReport
      ? "group"
      : "personal";

  const activeGroupReport = useMemo(() => {
    if (!hasGroupReports) return null;
    return (
      groupReports.find((g) => g.group_id === selectedGroupId) ??
      groupReports[0]
    );
  }, [groupReports, hasGroupReports, selectedGroupId]);

  const handleExportCsv = () => {
    if (!reportData) return;
    if (effectiveScope === "group" && activeGroupReport) {
      exportFinancialReportCsv({
        title: `Grup ${activeGroupReport.group_name}`,
        period: reportData.period,
        report: activeGroupReport,
      });
      toastSuccess(`Laporan grup ${activeGroupReport.group_name} diunduh`);
      return;
    }
    if (reportData.personal) {
      exportFinancialReportCsv({
        title: "Pribadi",
        period: reportData.period,
        report: reportData.personal,
      });
      toastSuccess("Laporan keuangan pribadi diunduh");
    }
  };

  const showSkeleton = isUserLoading || (isLoading && !reportData);

  return (
    <>
      <TransactionDateFilterDialog
        open={showDateModal}
        onClose={() => setShowDateModal(false)}
        startDate={draftStartDate}
        endDate={draftEndDate}
        onStartDateChange={setDraftStartDate}
        onEndDateChange={setDraftEndDate}
        onApply={handleApplyCustomDate}
        onReset={handleResetCustomDate}
        isRangeInvalid={isDateRangeInvalid}
        isRefreshing={isRefreshing}
      />

      <div className="space-y-4 sm:space-y-6">
        {/* Controls: Period Presets + Custom Date + Export */}
        <Card className="py-4 shadow-sm">
          <CardContent className="px-4 sm:px-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                {PRESET_OPTIONS.map((opt) => (
                  <Button
                    key={opt.id}
                    type="button"
                    size="sm"
                    variant={periodPreset === opt.id ? "default" : "outline"}
                    onClick={() => handleSelectPreset(opt.id)}
                    disabled={showSkeleton || isRefreshing}
                    className="h-9 w-full justify-center px-3 text-xs sm:w-auto sm:text-sm"
                  >
                    {opt.label}
                  </Button>
                ))}

                <Button
                  type="button"
                  size="sm"
                  variant={periodPreset === "custom" ? "default" : "outline"}
                  onClick={handleOpenCustomDate}
                  disabled={showSkeleton || isRefreshing}
                  className="h-9 w-full justify-center gap-1.5 px-3 text-xs sm:w-auto sm:text-sm"
                >
                  <Calendar className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span className="truncate">
                    {periodPreset === "custom" && reportData?.period.label
                      ? reportData.period.label
                      : "Pilih Tanggal"}
                  </span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleExportCsv}
                  disabled={showSkeleton || isRefreshing || !reportData}
                  className="h-9 w-full justify-center gap-1.5 px-3 text-xs sm:hidden"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  Export CSV
                </Button>
              </div>

              <div
                className={`${
                  reportData?.period.label ? "flex" : "hidden sm:flex"
                } items-center justify-between gap-2 border-t border-border/60 pt-2.5 lg:justify-end lg:border-t-0 lg:pt-0`}
              >
                {reportData?.period.label ? (
                  <div className="flex w-full items-center justify-between gap-2 text-xs sm:w-auto sm:justify-start sm:text-sm">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      {isRefreshing && (
                        <LoaderIcon className="h-3.5 w-3.5 animate-spin" />
                      )}
                      Periode aktif
                    </span>
                    <strong className="font-medium text-foreground">
                      {reportData.period.label}
                    </strong>
                  </div>
                ) : (
                  <span />
                )}

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleExportCsv}
                  disabled={showSkeleton || isRefreshing || !reportData}
                  className="hidden h-9 shrink-0 gap-1.5 px-3 text-xs sm:inline-flex sm:text-sm"
                >
                  <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  Export CSV
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Error state */}
        {fetchError && !showSkeleton && (
          <div className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300 sm:flex-row sm:items-center sm:justify-between">
            <p>{fetchError}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void fetchReport(dateRange)}
            >
              Coba lagi
            </Button>
          </div>
        )}

        {showSkeleton ? (
          <div className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-28 rounded-xl" />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
              <Skeleton className="h-72 rounded-xl" />
              <Skeleton className="h-72 rounded-xl" />
            </div>
            <Skeleton className="h-64 rounded-xl" />
          </div>
        ) : reportData ? (
          <>
            {/* Scope Switcher: Only shown when BOTH Personal & Group reports exist */}
            {showDualScopeTabs && (
              <div className="grid w-full grid-cols-2 gap-1.5 rounded-xl border border-border bg-muted/50 p-1 sm:inline-flex sm:w-auto">
                <button
                  type="button"
                  onClick={() => setActiveScope("personal")}
                  className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                    effectiveScope === "personal"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <User className="h-4 w-4 shrink-0" />
                  <span>Pribadi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveScope("group")}
                  className={`relative flex items-center justify-center rounded-lg px-9 py-2 text-sm font-medium transition sm:pl-4 sm:pr-10 ${
                    effectiveScope === "group"
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Users className="h-4 w-4 shrink-0" />
                    <span>Grup</span>
                  </span>
                  <Badge
                    variant="secondary"
                    className="absolute right-2 top-1/2 h-5 min-w-5 -translate-y-1/2 px-1.5 py-0 text-[11px] leading-none tabular-nums"
                  >
                    {groupReports.length}
                  </Badge>
                </button>
              </div>
            )}

            {/* Personal Report */}
            {effectiveScope === "personal" && reportData.personal && (
              <div className="space-y-4 sm:space-y-6">
                {!showDualScopeTabs && (
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-emerald-600" />
                    <h2 className="text-base font-semibold text-foreground sm:text-lg">
                      Laporan Keuangan Pribadi
                    </h2>
                  </div>
                )}

                <ReportBreakdownSection
                  report={reportData.personal}
                  periodLabel={reportData.period.label}
                  onTransactionMutated={() => fetchReport(dateRange)}
                  isRefreshing={isRefreshing}
                />
              </div>
            )}

            {/* Group Reports (per group) */}
            {effectiveScope === "group" && hasGroupReports && (
              <div className="space-y-4 sm:space-y-6">
                {/* Per-Group Selector (shown when user has multiple groups) */}
                {groupReports.length > 1 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-emerald-600" />
                        <h2 className="text-base font-semibold text-foreground sm:text-lg">
                          Pilih Grup
                        </h2>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {groupReports.length} grup aktif
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {groupReports.map((g) => {
                        const isSelected =
                          activeGroupReport?.group_id === g.group_id;
                        return (
                          <button
                            key={g.group_id}
                            type="button"
                            onClick={() => setSelectedGroupId(g.group_id)}
                            className={`flex flex-col gap-1.5 rounded-xl border p-3.5 text-left transition ${
                              isSelected
                                ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600/30 dark:bg-emerald-950/30"
                                : "border-border bg-card hover:bg-muted/40"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-sm font-semibold text-foreground">
                                {g.group_name}
                              </span>
                              <Badge
                                variant="outline"
                                className="shrink-0 text-[10px]"
                              >
                                {g.member_count} anggota
                              </Badge>
                            </div>
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="text-muted-foreground">
                                Saldo grup
                              </span>
                              <span className="font-semibold tabular-nums text-foreground">
                                {formatMoney(
                                  g.summary.total_balance,
                                  g.summary.currency,
                                )}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                              <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                                +
                                {formatMoney(
                                  g.summary.total_income,
                                  g.summary.currency,
                                )}
                              </span>
                              <span className="tabular-nums text-red-600 dark:text-red-400">
                                -
                                {formatMoney(
                                  g.summary.total_expense,
                                  g.summary.currency,
                                )}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Selected Group Report Details */}
                {activeGroupReport && (
                  <div className="space-y-4 sm:space-y-6">
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-4 py-3">
                      <span className="text-sm font-semibold text-foreground sm:text-base">
                        {activeGroupReport.group_name}
                      </span>
                      {activeGroupReport.group_type && (
                        <Badge variant="outline" className="text-[11px]">
                          {activeGroupReport.group_type}
                        </Badge>
                      )}
                      <Badge
                        variant="secondary"
                        className="capitalize text-[11px]"
                      >
                        {activeGroupReport.role}
                      </Badge>
                      <span className="ml-auto text-xs text-muted-foreground">
                        {activeGroupReport.member_count} anggota
                      </span>
                    </div>

                    <ReportBreakdownSection
                      report={activeGroupReport}
                      periodLabel={reportData.period.label}
                      isGroupReport
                      groupHref={`/dashboard/groups/${activeGroupReport.group_id}`}
                      onTransactionMutated={() => fetchReport(dateRange)}
                      isRefreshing={isRefreshing}
                    />
                  </div>
                )}
              </div>
            )}
          </>
        ) : null}
      </div>
    </>
  );
}
