"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  Download,
  LoaderIcon,
  Settings2,
  User,
  Users,
} from "lucide-react";
import { get, put } from "@/lib/axios";
import { useUser } from "@/components/providers/UserProvider";
import { useDataSyncStore } from "@/store/useDataSyncStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import TransactionDateFilterDialog from "@/components/transactions/TransactionDateFilterDialog";
import { PeriodSettingsDialog } from "@/components/period/PeriodSettingsDialog";
import ReportBreakdownSection from "@/components/reports/ReportBreakdownSection";
import { ReportContentSkeleton } from "@/components/reports/ReportSkeleton";
import { formatMoney } from "@/lib/accountHelpers";
import { exportFinancialReportCsv } from "@/lib/reportExport";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import type { Profile } from "@/lib/types/profile";
import type { GroupDetailResponse, GroupPayload } from "@/lib/types/group";
import type {
  FinancialReportData,
  FinancialReportResponse,
} from "@/lib/types/report";

type PeriodPreset =
  | "this_period"
  | "last_period"
  | "this_year"
  | "custom";

type DateRange = {
  start?: string;
  end?: string;
};

const PRESET_OPTIONS: Array<{
  id: Exclude<PeriodPreset, "custom">;
  label: string;
}> = [
  { id: "this_period", label: "Bulan Ini" },
  { id: "last_period", label: "Bulan Lalu" },
  { id: "this_year", label: "Tahun Ini" },
];

export default function ReportsPage() {
  const { user, setUser, isLoading: isUserLoading } = useUser();

  const [reportData, setReportData] = useState<FinancialReportData | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>("this_period");
  const [dateRange, setDateRange] = useState<DateRange>({});
  const [showDateModal, setShowDateModal] = useState(false);
  const [draftStartDate, setDraftStartDate] = useState("");
  const [draftEndDate, setDraftEndDate] = useState("");
  const [showPeriodSettings, setShowPeriodSettings] = useState(false);
  const [isSavingPeriod, setIsSavingPeriod] = useState(false);

  const [activeScope, setActiveScope] = useState<"personal" | "group">(
    "personal",
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const hasLoadedInitialRef = useRef(false);

  const userId = user?.data?.id;

  const fetchReport = useCallback(
    async (
      options: {
        preset: PeriodPreset;
        range: DateRange;
      },
      initial = false,
    ) => {
      if (!userId) {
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
        if (
          options.preset === "custom" &&
          (options.range.start || options.range.end)
        ) {
          if (options.range.start) params.set("start_date", options.range.start);
          if (options.range.end) params.set("end_date", options.range.end);
        } else {
          params.set(
            "preset",
            options.preset === "custom" ? "this_period" : options.preset,
          );
        }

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
    [isUserLoading, userId],
  );

  if (!isUserLoading && !userId && isLoading) {
    setIsLoading(false);
  }

  useEffect(() => {
    if (isUserLoading || !userId) return;
    if (hasLoadedInitialRef.current) return;
    hasLoadedInitialRef.current = true;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void fetchReport({ preset: "this_period", range: {} }, true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fetchReport, isUserLoading, userId]);

  const reloadCurrentReport = useCallback(
    () =>
      fetchReport({
        preset: periodPreset,
        range: dateRange,
      }),
    [dateRange, fetchReport, periodPreset],
  );

  const dataVersion = useDataSyncStore((s) => s.dataVersion);
  useEffect(() => {
    if (dataVersion === 0 || isUserLoading || !userId) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void reloadCurrentReport();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [dataVersion, isUserLoading, reloadCurrentReport, userId]);

  const handleSelectPreset = (preset: Exclude<PeriodPreset, "custom">) => {
    setPeriodPreset(preset);
    setDateRange({});
    void fetchReport({ preset, range: {} });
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

  const activePeriod = useMemo(() => {
    if (!reportData) return null;
    if (effectiveScope === "group" && activeGroupReport?.period) {
      return activeGroupReport.period;
    }
    if (effectiveScope === "personal" && reportData.personal?.period) {
      return reportData.personal.period;
    }
    return reportData.period;
  }, [activeGroupReport, effectiveScope, reportData]);

  const canConfigureActivePeriod =
    effectiveScope === "personal" ||
    (effectiveScope === "group" &&
      Boolean(activeGroupReport) &&
      (activeGroupReport?.role === "owner" ||
        activeGroupReport?.role === "admin"));

  const handleOpenCustomDate = () => {
    setDraftStartDate(dateRange.start ?? activePeriod?.start_date ?? "");
    setDraftEndDate(dateRange.end ?? activePeriod?.end_date ?? "");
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
    const nextPreset: PeriodPreset =
      nextRange.start || nextRange.end ? "custom" : "this_period";
    setPeriodPreset(nextPreset);
    setDateRange(nextRange);
    setShowDateModal(false);
    void fetchReport({ preset: nextPreset, range: nextRange });
  };

  const handleResetCustomDate = () => {
    setDraftStartDate("");
    setDraftEndDate("");
    setPeriodPreset("this_period");
    setDateRange({});
    setShowDateModal(false);
    void fetchReport({ preset: "this_period", range: {} });
  };

  const handleSaveScopePeriod = async (startDay: number) => {
    if (isSavingPeriod) return;
    setIsSavingPeriod(true);
    try {
      if (effectiveScope === "group" && activeGroupReport) {
        await put<GroupDetailResponse, GroupPayload>(
          `/groups/${activeGroupReport.group_id}`,
          {
            name: activeGroupReport.group_name,
            type: activeGroupReport.group_type || "Lainnya",
            period_start_day: startDay,
          },
        );
        toastSuccess(
          `Periode grup "${activeGroupReport.group_name}" diatur mulai tanggal ${startDay}`,
        );
      } else {
        await put<{ data: Profile }>("/profile", {
          period_start_day: startDay,
        });
        setUser((prev) =>
          prev
            ? {
                ...prev,
                userProfile: {
                  ...prev.userProfile,
                  periodStartDay: startDay,
                },
              }
            : prev,
        );
        toastSuccess(`Periode pribadi diatur mulai tanggal ${startDay}`);
      }
      setShowPeriodSettings(false);
      setPeriodPreset("this_period");
      setDateRange({});
      await fetchReport({ preset: "this_period", range: {} });
    } catch (error) {
      toastError(
        getFriendlyErrorMessage(error, {
          context: effectiveScope === "group" ? "group" : "profile",
          fallback: "Gagal menyimpan pengaturan periode.",
        }),
      );
    } finally {
      setIsSavingPeriod(false);
    }
  };

  const handleExportCsv = () => {
    if (!reportData) return;
    if (effectiveScope === "group" && activeGroupReport) {
      exportFinancialReportCsv({
        title: `Grup ${activeGroupReport.group_name}`,
        period: activeGroupReport.period ?? reportData.period,
        report: activeGroupReport,
      });
      toastSuccess(`Laporan grup ${activeGroupReport.group_name} diunduh`);
      return;
    }
    if (reportData.personal) {
      exportFinancialReportCsv({
        title: "Pribadi",
        period: reportData.personal.period ?? reportData.period,
        report: reportData.personal,
      });
      toastSuccess("Laporan keuangan pribadi diunduh");
    }
  };

  const showSkeleton = isUserLoading || (isLoading && !reportData);
  const activeStartDay =
    activePeriod?.start_day ??
    (effectiveScope === "personal"
      ? (user?.userProfile?.periodStartDay ?? 1)
      : 1);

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

      <PeriodSettingsDialog
        open={showPeriodSettings}
        onOpenChange={setShowPeriodSettings}
        title="Pengaturan Periode"
        description=""
        initialStartDay={activeStartDay}
        isSaving={isSavingPeriod}
        onSave={handleSaveScopePeriod}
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
                    {periodPreset === "custom" && activePeriod?.label
                      ? activePeriod.label
                      : "Pilih Tanggal"}
                  </span>
                </Button>

                {canConfigureActivePeriod && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowPeriodSettings(true)}
                    disabled={showSkeleton || isRefreshing}
                    className="h-9 w-full justify-center gap-1.5 px-3 text-xs sm:w-auto sm:text-sm"
                  >
                    <Settings2 className="h-3.5 w-3.5 shrink-0" />
                    Atur Siklus
                  </Button>
                )}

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
                  activePeriod?.label ? "flex" : "hidden sm:flex"
                } items-center justify-between gap-2 border-t border-border/60 pt-2.5 lg:justify-end lg:border-t-0 lg:pt-0`}
              >
                {activePeriod?.label ? (
                  <div className="flex w-full items-center justify-between gap-2 text-xs sm:w-auto sm:justify-start sm:text-sm">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      {isRefreshing && (
                        <LoaderIcon className="h-3.5 w-3.5 animate-spin" />
                      )}
                      Periode aktif
                    </span>
                    <strong className="font-medium text-foreground">
                      {activePeriod.label}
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
              onClick={() => void reloadCurrentReport()}
            >
              Coba lagi
            </Button>
          </div>
        )}

        {showSkeleton ? (
          <ReportContentSkeleton />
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
                  periodLabel={
                    reportData.personal.period?.label ?? reportData.period.label
                  }
                  onTransactionMutated={reloadCurrentReport}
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
                            {g.period?.label && (
                              <span className="truncate text-[11px] text-muted-foreground">
                                {g.period.label}
                              </span>
                            )}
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
                      periodLabel={
                        activeGroupReport.period?.label ??
                        reportData.period.label
                      }
                      isGroupReport
                      groupHref={`/dashboard/groups/${activeGroupReport.group_id}`}
                      onTransactionMutated={reloadCurrentReport}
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
