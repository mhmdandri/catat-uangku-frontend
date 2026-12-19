"use client";
import React, { useMemo, useState, useEffect, useCallback, useRef } from "react";
import FilterCard from "@/components/transactions/FilterCard";
import TransactionTable from "@/components/transactions/TransactionTable";
import HeaderCards from "./HeaderCard";
import {
  Transaction,
  TransactionListResponse,
  TransactionPagination,
  TransactionSummary,
  TransactionType,
} from "@/lib/types/transaction";
import AddTransaction from "./AddTransaction";
import EditTransaction from "./EditTransaction";
import TransferForm from "./TransferForm";
import { useModalStore } from "@/store/useModalStore";
import { useUser } from "../providers/UserProvider";
import { del, get } from "@/lib/axios";
import { Button } from "@/components/ui/button";
import TransactionDateFilterDialog from "./TransactionDateFilterDialog";
import { usePageLoadState } from "@/hooks/usePageLoadState";
import DialogDelete from "../DialogDelete";
import { toastError, toastSuccess } from "@/lib/toast";
import axios from "axios";

const TRANSACTION_PAGE_SIZE = 5;

interface TransactionPageProps {
  initialUserId?: string;
  data: Transaction[];
  summary?: TransactionSummary;
  pagination?: TransactionPagination;
}

type DateRange = {
  start?: string;
  end?: string;
};

export default function TransactionPage({
  initialUserId,
  data,
  summary,
  pagination,
}: TransactionPageProps) {
  const { isOpen, closeModal, openModal } = useModalStore();
  const { user, isLoading: isUserLoading } = useUser();
  const activeUserId = user?.data.id ?? initialUserId;
  const [filterType, setFilterType] = useState<"all" | TransactionType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showModalDelete, setShowModalDelete] = useState(false);
  const [selectedTransactionId, setSelectedTransactionId] = useState<
    string | null
  >(null);
  const [transactions, setTransactions] = useState<Transaction[]>(data);
  const [summaryState, setSummaryState] = useState<TransactionSummary | null>(
    summary ?? null
  );
  const [txPage, setTxPage] = useState(pagination?.page ?? 1);
  const [paginationState, setPaginationState] = useState<TransactionPagination>(
    () =>
      pagination ?? {
        page: 1,
        limit: TRANSACTION_PAGE_SIZE,
        total_items: data.length,
        total_pages: data.length > 0 ? 1 : 0,
      }
  );
  const [dateRange, setDateRange] = useState<DateRange>({});
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const [isTransactionsRefreshing, setIsTransactionsRefreshing] =
    useState(false);
  const [isTransactionMutating, setIsTransactionMutating] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const lastSubmittedSearchRef = useRef("");
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const txQueryRef = useRef<{
    dateRange: DateRange;
    page: number;
    filterType: "all" | TransactionType;
    searchQuery: string;
  }>({
    dateRange: {},
    page: pagination?.page ?? 1,
    filterType: "all",
    searchQuery: "",
  });

  useEffect(() => {
    setTransactions(data);
    setSummaryState(summary ?? null);
    const nextPagination: TransactionPagination = pagination ?? {
      page: 1,
      limit: TRANSACTION_PAGE_SIZE,
      total_items: data.length,
      total_pages: data.length > 0 ? 1 : 0,
    };
    setTxPage(nextPagination.page);
    setPaginationState(nextPagination);
  }, [data, pagination, summary]);

  useEffect(() => {
    txQueryRef.current = {
      dateRange,
      page: txPage,
      filterType,
      searchQuery,
    };
  }, [dateRange, filterType, searchQuery, txPage]);

  const buildTxQuery = useCallback(
    (
      range: DateRange,
      page: number,
      type: "all" | TransactionType,
      search: string
    ) => {
      const params = new URLSearchParams();
      if (range?.start) params.set("start_date", range.start);
      if (range?.end) params.set("end_date", range.end);
      if (type !== "all") params.set("type", type);
      const trimmedSearch = search.trim();
      if (trimmedSearch) params.set("q", trimmedSearch);
      params.set("page", String(page));
      params.set("limit", String(TRANSACTION_PAGE_SIZE));
      return `?${params.toString()}`;
    },
    []
  );

  const applyPaginatedResponse = useCallback(
    (res: TransactionListResponse, requestedPage: number) => {
      const fallbackTotal = res.data?.length ?? 0;
      const nextPagination: TransactionPagination = res.pagination ?? {
        page: requestedPage,
        limit: TRANSACTION_PAGE_SIZE,
        total_items: fallbackTotal,
        total_pages: fallbackTotal > 0 ? 1 : 0,
      };
      setTransactions(res.data ?? []);
      setSummaryState(res.summary ?? null);
      setPaginationState(nextPagination);
      return nextPagination;
    },
    []
  );

  const fetchTransactions = useCallback(
    async (overrides?: {
      range?: DateRange;
      page?: number;
      type?: "all" | TransactionType;
      search?: string;
    }) => {
      if (!activeUserId) {
        if (!isUserLoading) {
          setFetchError("Pengguna tidak ditemukan");
        }
        return;
      }

      const current = txQueryRef.current;
      const targetRange = overrides?.range ?? current.dateRange;
      const targetPage = overrides?.page ?? current.page;
      const targetType = overrides?.type ?? current.filterType;
      const targetSearch = overrides?.search ?? current.searchQuery;
      lastSubmittedSearchRef.current = targetSearch.trim();

      const reqId = ++requestIdRef.current;
      setIsTransactionsRefreshing(true);
      setFetchError(null);

      try {
        const query = buildTxQuery(
          targetRange,
          targetPage,
          targetType,
          targetSearch
        );
        const res = await get<TransactionListResponse>(
          `/transactions/user/${activeUserId}${query}`
        );
        if (reqId !== requestIdRef.current) return;

        const nextPagination = applyPaginatedResponse(res, targetPage);
        if (
          nextPagination.total_pages > 0 &&
          targetPage > nextPagination.total_pages
        ) {
          const clampedPage = nextPagination.total_pages;
          setTxPage(clampedPage);
          txQueryRef.current = {
            dateRange: targetRange,
            page: clampedPage,
            filterType: targetType,
            searchQuery: targetSearch,
          };
          const clampedRes = await get<TransactionListResponse>(
            `/transactions/user/${activeUserId}${buildTxQuery(
              targetRange,
              clampedPage,
              targetType,
              targetSearch
            )}`
          );
          if (reqId !== requestIdRef.current) return;
          applyPaginatedResponse(clampedRes, clampedPage);
        }
      } catch {
        if (reqId === requestIdRef.current) {
          setFetchError("Gagal memuat transaksi");
        }
      } finally {
        if (reqId === requestIdRef.current) {
          setIsTransactionsRefreshing(false);
        }
      }
    },
    [activeUserId, applyPaginatedResponse, buildTxQuery, isUserLoading]
  );

  const handleRefresh = useCallback(() => {
    void fetchTransactions();
  }, [fetchTransactions]);

  const handleRefreshFromStart = useCallback(() => {
    setTxPage(1);
    txQueryRef.current = {
      ...txQueryRef.current,
      page: 1,
    };
    void fetchTransactions({ page: 1 });
  }, [fetchTransactions]);

  const cancelPendingSearch = useCallback(() => {
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
  }, []);

  const executeSearch = useCallback(
    (nextSearch: string) => {
      cancelPendingSearch();
      setTxPage(1);
      txQueryRef.current = {
        ...txQueryRef.current,
        page: 1,
        searchQuery: nextSearch,
      };
      void fetchTransactions({ page: 1, search: nextSearch });
    },
    [cancelPendingSearch, fetchTransactions]
  );

  const handleSearchSubmit = useCallback(() => {
    executeSearch(searchQuery);
  }, [executeSearch, searchQuery]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery("");
    if (lastSubmittedSearchRef.current !== "") {
      executeSearch("");
    } else {
      cancelPendingSearch();
    }
  }, [cancelPendingSearch, executeSearch]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed === lastSubmittedSearchRef.current) {
      cancelPendingSearch();
      return;
    }
    if (!activeUserId) return;

    cancelPendingSearch();
    searchDebounceRef.current = setTimeout(() => {
      searchDebounceRef.current = null;
      setTxPage(1);
      txQueryRef.current = {
        ...txQueryRef.current,
        page: 1,
        searchQuery,
      };
      void fetchTransactions({ page: 1, search: searchQuery });
    }, 300);

    return () => {
      cancelPendingSearch();
    };
  }, [activeUserId, cancelPendingSearch, fetchTransactions, searchQuery]);

  const openFilterModal = useCallback(() => {
    setFilterStartDate(dateRange.start ?? "");
    setFilterEndDate(dateRange.end ?? "");
    setShowFilterModal(true);
  }, [dateRange.end, dateRange.start]);

  const handleApplyDateFilter = useCallback(() => {
    cancelPendingSearch();
    const nextRange: DateRange = {
      start: filterStartDate || undefined,
      end: filterEndDate || undefined,
    };
    setDateRange(nextRange);
    setTxPage(1);
    txQueryRef.current = {
      ...txQueryRef.current,
      dateRange: nextRange,
      page: 1,
    };
    setShowFilterModal(false);
    void fetchTransactions({ range: nextRange, page: 1 });
  }, [cancelPendingSearch, fetchTransactions, filterEndDate, filterStartDate]);

  const handleResetDateFilter = useCallback(() => {
    cancelPendingSearch();
    setFilterStartDate("");
    setFilterEndDate("");
    setDateRange({});
    setTxPage(1);
    txQueryRef.current = {
      ...txQueryRef.current,
      dateRange: {},
      page: 1,
    };
    setShowFilterModal(false);
    void fetchTransactions({ range: {}, page: 1 });
  }, [cancelPendingSearch, fetchTransactions]);

  const handleFilterTypeChange = useCallback(
    (nextType: "all" | TransactionType) => {
      cancelPendingSearch();
      setFilterType(nextType);
      setTxPage(1);
      txQueryRef.current = {
        ...txQueryRef.current,
        filterType: nextType,
        page: 1,
      };
      void fetchTransactions({ page: 1, type: nextType });
    },
    [cancelPendingSearch, fetchTransactions]
  );

  const handleResetAllFilters = useCallback(() => {
    cancelPendingSearch();
    setSearchQuery("");
    setFilterType("all");
    setFilterStartDate("");
    setFilterEndDate("");
    setDateRange({});
    setTxPage(1);
    txQueryRef.current = {
      dateRange: {},
      page: 1,
      filterType: "all",
      searchQuery: "",
    };
    void fetchTransactions({ range: {}, page: 1, type: "all", search: "" });
  }, [cancelPendingSearch, fetchTransactions]);

  const handlePageChange = useCallback(
    (nextPage: number) => {
      if (
        nextPage < 1 ||
        (paginationState.total_pages > 0 &&
          nextPage > paginationState.total_pages) ||
        nextPage === txPage
      ) {
        return;
      }
      setTxPage(nextPage);
      txQueryRef.current = {
        ...txQueryRef.current,
        page: nextPage,
      };
      void fetchTransactions({ page: nextPage });
    },
    [fetchTransactions, paginationState.total_pages, txPage]
  );
  const isDateRangeInvalid =
    filterStartDate.length > 0 &&
    filterEndDate.length > 0 &&
    new Date(filterEndDate) < new Date(filterStartDate);
  const withTransactionMutation = useCallback(
    async (action: () => void | Promise<void>) => {
      if (isTransactionMutating) return;
      setIsTransactionMutating(true);
      try {
        await action();
      } finally {
        setIsTransactionMutating(false);
      }
    },
    [isTransactionMutating]
  );
  const handleEdit = useCallback(
    (id: string) => {
      setSelectedTransactionId(id);
      openModal("editTransaction");
    },
    [openModal]
  );
  const handleCloseEdit = useCallback(() => {
    closeModal("editTransaction");
    setSelectedTransactionId(null);
  }, [closeModal]);
  const handleConfirmDelete = useCallback((id: string) => {
    setShowModalDelete(true);
    setSelectedTransactionId(id);
  }, []);
  const handleDelete = useCallback(
    (id: string) => {
      void withTransactionMutation(async () => {
        try {
          await del(`/transactions/${id}`);
          setShowModalDelete(false);
          setSelectedTransactionId(null);
          toastSuccess("Transaksi berhasil dihapus");
          await fetchTransactions();
        } catch (error) {
          if (axios.isAxiosError(error)) {
            const message =
              (error.response?.data as { error?: string })?.error ??
              error.message;
            toastError(message);
          }
        }
      });
    },
    [fetchTransactions, withTransactionMutation]
  );
  const selectedTransaction = useMemo(
    () => transactions.find((t) => t.id === selectedTransactionId) ?? null,
    [transactions, selectedTransactionId]
  );

  const derivedTotals = useMemo(() => {
    return transactions.reduce(
      (acc, t) => {
        const amount = t.total_amount ?? 0;
        if (t.type === "income") acc.totalIncome += amount;
        if (t.type === "expense") acc.totalExpense += Math.abs(amount);
        acc.totalCount += 1;
        return acc;
      },
      { totalCount: 0, totalIncome: 0, totalExpense: 0 }
    );
  }, [transactions]);
  const totalCount = summaryState?.totalCount ?? derivedTotals.totalCount;
  const totalIncome = summaryState?.totalIncome ?? derivedTotals.totalIncome;
  const totalExpense = summaryState?.totalExpense ?? derivedTotals.totalExpense;
  const { isPageLoading, isListLoading } = usePageLoadState({
    isUserLoading: !activeUserId && isUserLoading,
    itemsLength: transactions.length,
    isRefreshing: isTransactionsRefreshing,
  });
  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    filterType !== "all" ||
    Boolean(dateRange.start || dateRange.end);

  return (
    <>
      {showModalDelete && (
        <DialogDelete
          open={showModalDelete}
          title="Hapus Transaksi"
          description="Apakah Anda yakin ingin menghapus transaksi ini? Tindakan ini tidak dapat dibatalkan."
          onClose={() => setShowModalDelete(false)}
          onDelete={() => handleDelete(selectedTransactionId!)}
        />
      )}
      <AddTransaction
        open={isOpen("transaction")}
        onClose={() => closeModal("transaction")}
        setForm={() => {}}
        onSubmit={handleRefreshFromStart}
      />
      <EditTransaction
        open={isOpen("editTransaction")}
        transaction={selectedTransaction}
        onClose={handleCloseEdit}
        onSubmit={handleRefresh}
      />
      <TransferForm
        isOpen={isOpen("transfer")}
        onClose={() => closeModal("transfer")}
        onSuccess={handleRefreshFromStart}
      />
      <TransactionDateFilterDialog
        open={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        startDate={filterStartDate}
        endDate={filterEndDate}
        onStartDateChange={setFilterStartDate}
        onEndDateChange={setFilterEndDate}
        onApply={handleApplyDateFilter}
        onReset={handleResetDateFilter}
        isRangeInvalid={isDateRangeInvalid}
        isRefreshing={isTransactionsRefreshing}
      />
      <main className="flex-1 overflow-y-auto">
        <div className="space-y-4 sm:space-y-6">
          <HeaderCards
            totalCount={totalCount}
            totalIncome={totalIncome}
            totalExpense={totalExpense}
            isLoading={isPageLoading}
          />

          <FilterCard
            filterType={filterType}
            onChangeFilter={handleFilterTypeChange}
            searchQuery={searchQuery}
            onChangeSearch={setSearchQuery}
            onSubmitSearch={handleSearchSubmit}
            onClearSearch={handleClearSearch}
            onOpenAdvancedFilter={openFilterModal}
            isDisabled={isPageLoading || isTransactionsRefreshing}
            isSearchDisabled={isPageLoading}
            isRefreshing={isTransactionsRefreshing}
          />

          {fetchError && !isPageLoading && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              <p>{fetchError}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                className="mt-2"
                disabled={isTransactionsRefreshing}
              >
                Coba lagi
              </Button>
            </div>
          )}

          <TransactionTable
            transactions={transactions}
            pagination={paginationState}
            onPageChange={handlePageChange}
            onEdit={handleEdit}
            onDelete={handleConfirmDelete}
            isLoading={isListLoading || isTransactionsRefreshing}
            isActionDisabled={isTransactionsRefreshing || isTransactionMutating}
            hasActiveFilter={hasActiveFilter}
            onResetFilters={handleResetAllFilters}
          />
        </div>
      </main>
    </>
  );
}
