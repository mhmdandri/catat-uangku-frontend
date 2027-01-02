"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CreditCard,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  CategoryExpenseChart,
  summarizeExpenseCategoriesFromTransactions,
  toCategoryExpenseChartData,
} from "../dashboard/CategoryChart";
import TitleCard from "../dashboard/TitleCard";
import { Button } from "../ui/button";
import { ScrollArea } from "../ui/scroll-area";
import {
  FloatingActionMenu,
  type FloatingActionMenuOption,
} from "../ui/FloatingActionMenu";
import { getTransactionFloatingOptions } from "@/lib/floatingMenuOptions";
import MemberList from "./MemberList";
import { GroupDetailSkeleton } from "./GroupSkeleton";
import TransactionList from "./TransactionList";
import AddGroupModal from "./AddGroupModal";
import AddMemberModal, {
  type CreatedInvitationResult,
} from "./AddMemberModal";
import AddTransaction from "../transactions/AddTransaction";
import EditTransaction from "../transactions/EditTransaction";
import TransferForm from "../transactions/TransferForm";
import TransactionDateFilterDialog from "../transactions/TransactionDateFilterDialog";
import { AddAccountModal } from "../accounts/AddAccountModal";
import DialogDelete from "../DialogDelete";
import { useUser } from "../providers/UserProvider";
import { useModalStore } from "@/store/useModalStore";
import { useGroupHeaderStore } from "@/store/useGroupHeaderStore";
import { del, get, post, put } from "@/lib/axios";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import { siteConfig } from "@/lib/site";
import {
  accountTypeStyles,
  createInitialAccountForm,
  formatMoney,
} from "@/lib/accountHelpers";
import type {
  Group,
  GroupDetailResponse,
  GroupInvitation,
  GroupMember,
  GroupPayload,
} from "@/lib/types/group";
import type {
  Account,
  AccountListResponse,
  AccountPayload,
  AddAccountFormData,
} from "@/lib/types/account";
import type {
  Transaction,
  TransactionListResponse,
  TransactionPagination,
  TransactionSummary,
  TransactionType,
} from "@/lib/types/transaction";

const GROUP_TX_PAGE_SIZE = 5;

type Props = {
  groupId: string;
};

type DateRange = {
  start?: string;
  end?: string;
};

type ConfirmDialogState =
  | { kind: "deleteTransaction"; transactionId: string }
  | { kind: "deleteGroup" }
  | { kind: "leaveGroup" }
  | { kind: "removeMember"; member: GroupMember }
  | null;

export default function GroupDetailView({ groupId }: Props) {
  const router = useRouter();
  const { user, isLoading: isUserLoading } = useUser();
  const userId = user?.data?.id;
  const { isOpen, openModal, closeModal } = useModalStore();

  const [group, setGroup] = useState<Group | null>(null);
  const [groupAccounts, setGroupAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [txSummary, setTxSummary] = useState<TransactionSummary | null>(null);
  const [pendingInvitations, setPendingInvitations] = useState<
    GroupInvitation[]
  >([]);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isTxRefreshing, setIsTxRefreshing] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [dateRange, setDateRange] = useState<DateRange>({});
  const [txPage, setTxPage] = useState(1);
  const [txFilterType, setTxFilterType] = useState<"all" | TransactionType>(
    "all",
  );
  const [txSearchQuery, setTxSearchQuery] = useState("");
  const [txPagination, setTxPagination] = useState<TransactionPagination>({
    page: 1,
    limit: GROUP_TX_PAGE_SIZE,
    total_items: 0,
    total_pages: 0,
  });
  const txRequestIdRef = useRef(0);
  const lastSubmittedSearchRef = useRef("");
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const txQueryRef = useRef<{
    dateRange: DateRange;
    page: number;
    filterType: "all" | TransactionType;
    searchQuery: string;
  }>({
    dateRange: {},
    page: 1,
    filterType: "all",
    searchQuery: "",
  });

  useEffect(() => {
    txQueryRef.current = {
      dateRange,
      page: txPage,
      filterType: txFilterType,
      searchQuery: txSearchQuery,
    };
  }, [dateRange, txFilterType, txPage, txSearchQuery]);

  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const [showFilterModal, setShowFilterModal] = useState(false);

  const [openEditGroup, setOpenEditGroup] = useState(false);
  const [openAddMember, setOpenAddMember] = useState(false);
  const [openAddAccount, setOpenAddAccount] = useState(false);
  const [openFloatingMenu, setOpenFloatingMenu] = useState(false);
  const [accountForm, setAccountForm] = useState<AddAccountFormData>(
    createInitialAccountForm(),
  );

  const [selectedTransactionId, setSelectedTransactionId] = useState<
    string | null
  >(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>(null);

  const buildTxQuery = useCallback(
    (
      range: DateRange,
      page: number,
      filterType: "all" | TransactionType,
      search: string,
    ) => {
      const params = new URLSearchParams();
      if (range?.start) params.set("start_date", range.start);
      if (range?.end) params.set("end_date", range.end);
      if (filterType !== "all") params.set("type", filterType);
      const trimmedSearch = search.trim();
      if (trimmedSearch) params.set("q", trimmedSearch);
      params.set("page", String(page));
      params.set("limit", String(GROUP_TX_PAGE_SIZE));
      return `?${params.toString()}`;
    },
    [],
  );

  const members = useMemo(
    () => (group?.members ?? []).filter((m) => m.is_active),
    [group?.members],
  );

  const myMember = useMemo(
    () => members.find((m) => m.user_id === user?.data?.id),
    [members, user?.data?.id],
  );
  const myRole = myMember?.role;
  const isAdmin = myRole === "owner" || myRole === "admin";
  const isOwner = myRole === "owner";

  const setGroupHeader = useGroupHeaderStore((state) => state.setGroupHeader);
  const setGroupHeaderError = useGroupHeaderStore(
    (state) => state.setGroupHeaderError,
  );
  const clearGroupHeader = useGroupHeaderStore(
    (state) => state.clearGroupHeader,
  );

  useEffect(() => {
    if (group) {
      document.title = `${group.name} | ${siteConfig.name}`;
      setGroupHeader({
        groupId: group.id,
        name: group.name,
        type: group.type,
        role: myRole,
        onEditGroup: isAdmin ? () => setOpenEditGroup(true) : undefined,
        onDeleteGroup: isOwner
          ? () => setConfirmDialog({ kind: "deleteGroup" })
          : undefined,
      });
    } else if (!isInitialLoading && !isUserLoading && fetchError) {
      setGroupHeaderError();
    }
  }, [
    fetchError,
    group,
    isAdmin,
    isInitialLoading,
    isOwner,
    isUserLoading,
    myRole,
    setGroupHeader,
    setGroupHeaderError,
  ]);

  useEffect(() => {
    return () => clearGroupHeader();
  }, [clearGroupHeader]);

  const memberNameByUserId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of members) {
      map[m.user_id] = m.user_name || m.user_email || "Anggota";
    }
    return map;
  }, [members]);

  const applyPaginatedTxResponse = useCallback(
    (res: TransactionListResponse, requestedPage: number) => {
      const fallbackTotal = res.data?.length ?? 0;
      const pagination: TransactionPagination = res.pagination ?? {
        page: requestedPage,
        limit: GROUP_TX_PAGE_SIZE,
        total_items: fallbackTotal,
        total_pages: fallbackTotal > 0 ? 1 : 0,
      };
      setTransactions(res.data ?? []);
      setTxSummary(res.summary ?? null);
      setTxPagination(pagination);
      return pagination;
    },
    [],
  );

  const fetchGroupTransactionsPage = useCallback(
    async (
      targetRange: DateRange,
      targetPage: number,
      targetType: "all" | TransactionType,
      targetSearch: string,
      reqId?: number,
    ) => {
      lastSubmittedSearchRef.current = targetSearch.trim();
      const initialRes = await get<TransactionListResponse>(
        `/transactions/group/${groupId}${buildTxQuery(targetRange, targetPage, targetType, targetSearch)}`,
      );
      if (reqId !== undefined && reqId !== txRequestIdRef.current) return;
      const pagination = applyPaginatedTxResponse(initialRes, targetPage);
      if (pagination.total_pages > 0 && targetPage > pagination.total_pages) {
        const clampedPage = pagination.total_pages;
        setTxPage(clampedPage);
        txQueryRef.current = {
          dateRange: targetRange,
          page: clampedPage,
          filterType: targetType,
          searchQuery: targetSearch,
        };
        const clampedRes = await get<TransactionListResponse>(
          `/transactions/group/${groupId}${buildTxQuery(targetRange, clampedPage, targetType, targetSearch)}`,
        );
        if (reqId !== undefined && reqId !== txRequestIdRef.current) return;
        applyPaginatedTxResponse(clampedRes, clampedPage);
      }
    },
    [applyPaginatedTxResponse, buildTxQuery, groupId],
  );

  const fetchTransactions = useCallback(
    async (overrides?: {
      range?: DateRange;
      page?: number;
      type?: "all" | TransactionType;
      search?: string;
    }) => {
      const current = txQueryRef.current;
      const targetRange = overrides?.range ?? current.dateRange;
      const targetPage = overrides?.page ?? current.page;
      const targetType = overrides?.type ?? current.filterType;
      const targetSearch = overrides?.search ?? current.searchQuery;

      const reqId = ++txRequestIdRef.current;
      setIsTxRefreshing(true);
      try {
        await fetchGroupTransactionsPage(
          targetRange,
          targetPage,
          targetType,
          targetSearch,
          reqId,
        );
      } catch (err) {
        if (reqId === txRequestIdRef.current) {
          toastError(
            getFriendlyErrorMessage(err, {
              context: "transaction",
              fallback: "Gagal memuat transaksi grup. Silakan coba lagi.",
            })
          );
        }
      } finally {
        if (reqId === txRequestIdRef.current) {
          setIsTxRefreshing(false);
        }
      }
    },
    [fetchGroupTransactionsPage],
  );

  const fetchGroupWorkspace = useCallback(
    async (overrides?: {
      range?: DateRange;
      page?: number;
      type?: "all" | TransactionType;
      search?: string;
    }) => {
      if (!userId) return;
      const current = txQueryRef.current;
      const targetRange = overrides?.range ?? current.dateRange;
      const targetPage = overrides?.page ?? current.page;
      const targetType = overrides?.type ?? current.filterType;
      const targetSearch = overrides?.search ?? current.searchQuery;
      const reqId = ++txRequestIdRef.current;

      setFetchError(null);
      try {
        const [groupRes, , accRes] = await Promise.all([
          get<GroupDetailResponse>(`/groups/${groupId}`),
          fetchGroupTransactionsPage(
            targetRange,
            targetPage,
            targetType,
            targetSearch,
            reqId,
          ),
          get<AccountListResponse>(`/accounts/user/${userId}`),
        ]);

        const loadedGroup = groupRes.data;
        setGroup(loadedGroup);
        setGroupAccounts(
          (accRes.data ?? []).filter(
            (acc) => acc.scope === "group" && acc.group_id === groupId,
          ),
        );

        const activeMembers = (loadedGroup.members ?? []).filter(
          (m) => m.is_active,
        );
        const role = activeMembers.find((m) => m.user_id === userId)?.role;
        if (role === "owner" || role === "admin") {
          const invRes = await get<{ data: GroupInvitation[] }>(
            `/invitations/group/${groupId}`,
          ).catch(() => ({ data: [] }));
          setPendingInvitations(invRes.data ?? []);
        } else {
          setPendingInvitations([]);
        }
      } catch (err) {
        setFetchError(
          getFriendlyErrorMessage(err, {
            context: "group",
            fallback: "Gagal memuat detail grup. Silakan coba lagi.",
          })
        );
      } finally {
        setIsInitialLoading(false);
      }
    },
    [fetchGroupTransactionsPage, groupId, userId],
  );

  useEffect(() => {
    if (!isUserLoading && userId) {
      queueMicrotask(() => {
        void fetchGroupWorkspace();
      });
    }
  }, [fetchGroupWorkspace, isUserLoading, userId]);

  const totalGroupBalance = useMemo(
    () =>
      groupAccounts.reduce((sum, acc) => sum + (Number(acc.balance) || 0), 0),
    [groupAccounts],
  );

  const primaryCurrency = groupAccounts[0]?.currency || "IDR";

  const derivedSummary = useMemo(() => {
    if (txSummary) return txSummary;
    return transactions.reduce(
      (acc, t) => {
        const amount = Math.abs(t.total_amount ?? 0);
        if (t.type === "income") acc.totalIncome += amount;
        if (t.type === "expense") acc.totalExpense += amount;
        acc.totalCount += 1;
        return acc;
      },
      { totalCount: 0, totalIncome: 0, totalExpense: 0 },
    );
  }, [transactions, txSummary]);

  const categoryExpenses = useMemo(() => {
    const points =
      txSummary?.expense_by_category ??
      summarizeExpenseCategoriesFromTransactions(transactions);
    return toCategoryExpenseChartData(points);
  }, [transactions, txSummary?.expense_by_category]);

  const selectedTransaction = useMemo(
    () => transactions.find((t) => t.id === selectedTransactionId) ?? null,
    [selectedTransactionId, transactions],
  );

  const isDateRangeInvalid =
    filterStartDate.length > 0 &&
    filterEndDate.length > 0 &&
    new Date(filterEndDate) < new Date(filterStartDate);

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
    [cancelPendingSearch, fetchTransactions],
  );

  const handleSearchSubmit = useCallback(() => {
    executeSearch(txSearchQuery);
  }, [executeSearch, txSearchQuery]);

  const handleClearSearch = useCallback(() => {
    setTxSearchQuery("");
    if (lastSubmittedSearchRef.current !== "") {
      executeSearch("");
    } else {
      cancelPendingSearch();
    }
  }, [cancelPendingSearch, executeSearch]);

  useEffect(() => {
    const trimmed = txSearchQuery.trim();
    if (trimmed === lastSubmittedSearchRef.current) {
      cancelPendingSearch();
      return;
    }
    if (isInitialLoading || !user?.data?.id) return;

    cancelPendingSearch();
    searchDebounceRef.current = setTimeout(() => {
      searchDebounceRef.current = null;
      setTxPage(1);
      txQueryRef.current = {
        ...txQueryRef.current,
        page: 1,
        searchQuery: txSearchQuery,
      };
      void fetchTransactions({ page: 1, search: txSearchQuery });
    }, 300);

    return () => {
      cancelPendingSearch();
    };
  }, [
    cancelPendingSearch,
    fetchTransactions,
    isInitialLoading,
    txSearchQuery,
    user?.data?.id,
  ]);

  const handleOpenDateFilter = () => {
    setFilterStartDate(dateRange.start ?? "");
    setFilterEndDate(dateRange.end ?? "");
    setShowFilterModal(true);
  };

  const handleApplyDateFilter = () => {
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
      filterType: txFilterType,
    };
    setShowFilterModal(false);
    void fetchTransactions({ range: nextRange, page: 1 });
  };

  const handleResetDateFilter = () => {
    cancelPendingSearch();
    setFilterStartDate("");
    setFilterEndDate("");
    setDateRange({});
    setTxPage(1);
    txQueryRef.current = {
      ...txQueryRef.current,
      dateRange: {},
      page: 1,
      filterType: txFilterType,
    };
    setShowFilterModal(false);
    void fetchTransactions({ range: {}, page: 1 });
  };

  const handleFilterTypeChange = (nextType: "all" | TransactionType) => {
    cancelPendingSearch();
    setTxFilterType(nextType);
    setTxPage(1);
    txQueryRef.current = {
      ...txQueryRef.current,
      dateRange,
      page: 1,
      filterType: nextType,
    };
    void fetchTransactions({ page: 1, type: nextType });
  };

  const handlePageChange = (nextPage: number) => {
    if (
      nextPage < 1 ||
      (txPagination.total_pages > 0 && nextPage > txPagination.total_pages) ||
      nextPage === txPage
    ) {
      return;
    }
    setTxPage(nextPage);
    txQueryRef.current = {
      ...txQueryRef.current,
      dateRange,
      page: nextPage,
      filterType: txFilterType,
    };
    void fetchTransactions({ page: nextPage });
  };

  const handleEditGroup = async (payload: GroupPayload) => {
    setIsMutating(true);
    try {
      const prevStartDay = group?.period_start_day ?? 1;
      const res = await put<GroupDetailResponse, GroupPayload>(
        `/groups/${groupId}`,
        payload,
      );
      setGroup(res.data);
      setOpenEditGroup(false);
      toastSuccess("Grup berhasil diperbarui");
      if (
        payload.period_start_day &&
        payload.period_start_day !== prevStartDay
      ) {
        setDateRange({});
        setTxPage(1);
        txQueryRef.current = {
          ...txQueryRef.current,
          dateRange: {},
          page: 1,
        };
        await fetchTransactions({ range: {}, page: 1 });
      }
      return true;
    } catch (err) {
      toastError(
        getFriendlyErrorMessage(err, {
          context: "group",
          fallback: "Gagal memperbarui grup. Silakan coba lagi.",
        })
      );
      return false;
    } finally {
      setIsMutating(false);
    }
  };

  const handleSendInvitation = async (data: {
    invitee_email: string;
    role: "admin" | "member";
  }): Promise<CreatedInvitationResult | null> => {
    setIsMutating(true);
    try {
      const res = await post<{ data: GroupInvitation; email_sent?: boolean }>(
        "/invitations",
        {
          group_id: groupId,
          invitee_email: data.invitee_email,
          role: data.role,
        }
      );
      toastSuccess(
        res.email_sent
          ? "Undangan berhasil dibuat & dikirim ke email"
          : "Undangan berhasil dibuat"
      );
      if (res.data) {
        setPendingInvitations((prev) => [res.data, ...prev]);
        return { invitation: res.data, emailSent: res.email_sent };
      }
      return null;
    } catch (err) {
      toastError(
        getFriendlyErrorMessage(err, {
          context: "invitation",
          fallback: "Gagal mengirim undangan. Silakan coba lagi.",
        })
      );
      return null;
    } finally {
      setIsMutating(false);
    }
  };

  const handleRevokeInvitation = async (invitationId: string) => {
    setIsMutating(true);
    try {
      await del(`/invitations/${invitationId}`);
      setPendingInvitations((prev) =>
        prev.filter((inv) => inv.id !== invitationId),
      );
      toastSuccess("Undangan berhasil dibatalkan");
    } catch (err) {
      toastError(
        getFriendlyErrorMessage(err, {
          context: "invitation",
          fallback: "Gagal membatalkan undangan. Silakan coba lagi.",
        })
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleCreateGroupAccount = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    setIsMutating(true);
    try {
      const payload: AccountPayload = {
        group_id: groupId,
        name: accountForm.name.trim(),
        type: accountForm.type,
        number:
          accountForm.type === "cash"
            ? null
            : accountForm.number?.trim() || null,
        first_balance: accountForm.first_balance || 0,
        currency: accountForm.currency?.trim() || "IDR",
        scope: "group",
        is_shared: true,
        is_active: true,
      };
      await post("/accounts", payload);
      setAccountForm(createInitialAccountForm());
      setOpenAddAccount(false);
      toastSuccess("Rekening grup berhasil ditambahkan");
      await fetchGroupWorkspace();
    } catch (err) {
      toastError(
        getFriendlyErrorMessage(err, {
          context: "account",
          fallback: "Gagal membuat rekening grup. Silakan coba lagi.",
        })
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmDialog) return;
    setIsMutating(true);
    try {
      if (confirmDialog.kind === "deleteTransaction") {
        await del(`/transactions/${confirmDialog.transactionId}`);
        setConfirmDialog(null);
        toastSuccess("Transaksi berhasil dihapus");
        await fetchGroupWorkspace();
        return;
      }
      if (confirmDialog.kind === "deleteGroup") {
        await del(`/groups/${groupId}`);
        setConfirmDialog(null);
        toastSuccess("Grup berhasil dihapus");
        router.replace("/dashboard/groups");
        router.refresh();
        return;
      }
      if (confirmDialog.kind === "leaveGroup" && user?.data?.id) {
        await del(`/groups/${groupId}/members/${user.data.id}`);
        setConfirmDialog(null);
        toastSuccess("Anda telah keluar dari grup");
        router.replace("/dashboard/groups");
        router.refresh();
        return;
      }
      if (confirmDialog.kind === "removeMember") {
        await del(`/groups/${groupId}/members/${confirmDialog.member.user_id}`);
        setConfirmDialog(null);
        toastSuccess("Anggota berhasil dikeluarkan");
        await fetchGroupWorkspace();
      }
    } catch (err) {
      toastError(
        getFriendlyErrorMessage(err, {
          context:
            confirmDialog.kind === "deleteTransaction"
              ? "transaction"
              : "group",
          fallback: "Gagal memproses tindakan. Silakan coba lagi.",
        })
      );
    } finally {
      setIsMutating(false);
    }
  };

  const confirmDialogCopy = useMemo(() => {
    if (!confirmDialog) {
      return { title: "", description: "", confirmLabel: "Hapus" };
    }
    switch (confirmDialog.kind) {
      case "deleteTransaction": {
        const targetTx = transactions.find(
          (tx) => tx.id === confirmDialog.transactionId
        );
        if (targetTx?.is_transfer) {
          return {
            title: "Hapus Transaksi Transfer",
            description:
              "Apakah Anda yakin ingin menghapus transaksi transfer ini? Kedua sisi transaksi (Transfer Out dan Transfer In) akan ikut terhapus.",
            confirmLabel: "Hapus",
          };
        }
        return {
          title: "Hapus Transaksi",
          description:
            "Apakah Anda yakin ingin menghapus transaksi grup ini? Saldo rekening akan otomatis disesuaikan.",
          confirmLabel: "Hapus",
        };
      }
      case "deleteGroup":
        return {
          title: "Hapus Grup",
          description:
            "Semua data anggota, rekening grup, dan transaksi dalam grup ini akan terhapus permanen.",
          confirmLabel: "Hapus Grup",
        };
      case "leaveGroup":
        return {
          title: "Keluar dari Grup",
          description:
            "Anda tidak akan lagi memiliki akses ke transaksi dan rekening grup ini setelah keluar.",
          confirmLabel: "Keluar",
        };
      case "removeMember": {
        const name =
          confirmDialog.member.user_name ||
          confirmDialog.member.user_email ||
          "anggota ini";
        return {
          title: "Keluarkan Anggota",
          description: `Apakah Anda yakin ingin mengeluarkan ${name} dari grup?`,
          confirmLabel: "Keluarkan",
        };
      }
    }
  }, [confirmDialog, transactions]);

  const refreshFromFirstPage = useCallback(() => {
    setTxPage(1);
    txQueryRef.current = {
      ...txQueryRef.current,
      dateRange,
      page: 1,
      filterType: txFilterType,
    };
    void fetchGroupWorkspace({ page: 1 });
  }, [dateRange, fetchGroupWorkspace, txFilterType]);

  const floatingMenuOptions = useMemo<FloatingActionMenuOption[]>(() => {
    const groupOptions: FloatingActionMenuOption[] = [];

    if (isOwner) {
      groupOptions.push({
        id: "delete-group",
        label: "Hapus Grup",
        icon: Trash2,
        badgeClass: "bg-red-500/15 text-red-600 dark:text-red-400",
        labelClass: "text-red-600 dark:text-red-400",
        onSelect: () => setConfirmDialog({ kind: "deleteGroup" }),
      });
    }

    if (isAdmin) {
      groupOptions.push({
        id: "edit-group",
        label: "Edit Grup",
        icon: Pencil,
        badgeClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
        onSelect: () => setOpenEditGroup(true),
      });
    }

    groupOptions.push({
      id: "add-account",
      label: "Tambah Rekening",
      icon: CreditCard,
      badgeClass: "bg-teal-500/15 text-teal-600 dark:text-teal-400",
      onSelect: () => setOpenAddAccount(true),
    });

    const transactionOptions = getTransactionFloatingOptions({
      onTransfer: () => openModal("transfer"),
      onIncome: () => openModal("transaction", { type: "income" }),
      onExpense: () => openModal("transaction", { type: "expense" }),
    });

    return [...groupOptions, ...transactionOptions];
  }, [isAdmin, isOwner, openModal]);

  if (isInitialLoading || isUserLoading) {
    return <GroupDetailSkeleton />;
  }

  if (fetchError || !group) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/groups"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Daftar Grup
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <p>{fetchError ?? "Grup tidak ditemukan"}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void fetchGroupWorkspace()}
            className="mt-3"
          >
            Coba lagi
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <AddTransaction
        open={isOpen("transaction")}
        onClose={() => closeModal("transaction")}
        onSubmit={refreshFromFirstPage}
        scope="group"
        groupId={groupId}
        isGroupAdmin={isAdmin}
      />

      <TransferForm
        isOpen={isOpen("transfer")}
        onClose={() => closeModal("transfer")}
        onSuccess={refreshFromFirstPage}
        defaultFromAccountId={groupAccounts[0]?.id}
      />

      <EditTransaction
        open={isOpen("editTransaction")}
        transaction={selectedTransaction}
        onClose={() => {
          closeModal("editTransaction");
          setSelectedTransactionId(null);
        }}
        onSubmit={() => void fetchGroupWorkspace()}
        isGroupAdmin={isAdmin}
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
        isRefreshing={isTxRefreshing}
      />

      <AddGroupModal
        open={openEditGroup}
        onOpenChange={setOpenEditGroup}
        mode="edit"
        initialData={{
          name: group.name,
          type: group.type,
          period_start_day: group.period_start_day ?? 1,
        }}
        onSubmit={handleEditGroup}
        isLoading={isMutating}
      />

      <AddMemberModal
        open={openAddMember}
        onOpenChange={setOpenAddMember}
        onSubmit={handleSendInvitation}
        isLoading={isMutating}
      />

      <AddAccountModal
        open={openAddAccount}
        formData={accountForm}
        onClose={() => setOpenAddAccount(false)}
        onChange={setAccountForm}
        onSubmit={handleCreateGroupAccount}
        isLoading={isMutating}
      />

      <DialogDelete
        open={confirmDialog !== null}
        title={confirmDialogCopy.title}
        description={confirmDialogCopy.description}
        confirmLabel={confirmDialogCopy.confirmLabel}
        onClose={() => setConfirmDialog(null)}
        onDelete={() => void handleConfirmAction()}
        isLoading={isMutating}
      />

      <div className="space-y-4 sm:space-y-6">
        {/* Summary Cards */}
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          <TitleCard
            title="Saldo Rekening Grup"
            total={totalGroupBalance}
            icon={<Wallet className="h-5 w-5 opacity-75" />}
            variant="primary"
            currency={primaryCurrency}
            subtitle={`${groupAccounts.length} rekening bersama`}
          />

          <TitleCard
            title="Pemasukan Grup"
            total={derivedSummary.totalIncome}
            icon={
              <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            }
            variant="income"
            currency={primaryCurrency}
            subtitle="Periode terpilih"
          />

          <TitleCard
            title="Pengeluaran Grup"
            total={derivedSummary.totalExpense}
            icon={
              <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />
            }
            variant="expense"
            currency={primaryCurrency}
            subtitle="Periode terpilih"
          />
        </div>

        {/* Group Shared Accounts & Expense Donut Chart */}
        <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
          <div className="flex flex-col rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
            <div className="mb-3 sm:mb-4 flex shrink-0 items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-emerald-600" />
                <h3 className="text-base sm:text-lg text-foreground">
                  Rekening Grup
                </h3>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setOpenAddAccount(true)}
                disabled={isMutating}
                className="hidden lg:inline-flex gap-1.5"
              >
                <Plus className="h-4 w-4" />
                Tambah Rekening
              </Button>
            </div>

            {groupAccounts.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                Belum ada rekening grup. Tambahkan minimal 1 rekening grup agar
                anggota dapat mencatat transaksi grup.
              </div>
            ) : (
              <ScrollArea className="w-full [&_[data-slot=scroll-area-viewport]]:max-h-[260px] [&_[data-slot=scroll-area-viewport]>div]:!block">
                <div className="grid gap-3 sm:grid-cols-2">
                  {groupAccounts.map((acc) => {
                    const style =
                      accountTypeStyles[acc.type] ?? accountTypeStyles.bank;
                    const Icon = style.icon;
                    return (
                      <div
                        key={acc.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border/80 p-3"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div
                            className={`shrink-0 rounded-lg p-2 ${style.color}`}
                          >
                            <Icon className="h-4 w-4 text-white" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {acc.name}
                            </p>
                            <p className="text-xs text-muted-foreground uppercase">
                              {acc.type}
                            </p>
                          </div>
                        </div>
                        <p className="shrink-0 text-sm font-semibold text-foreground">
                          {formatMoney(acc.balance ?? 0, acc.currency || "IDR")}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </div>

          <CategoryExpenseChart
            data={categoryExpenses}
            title="Pengeluaran Grup per Kategori"
            height={240}
            currency={primaryCurrency}
            emptyTitle="Belum ada pengeluaran pada periode ini"
            isLoading={isTxRefreshing && !txSummary}
          />
        </div>

        {/* Main Grid: Transactions + Members */}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col lg:col-span-2">
            <TransactionList
              transactions={transactions}
              memberNameByUserId={memberNameByUserId}
              isLoading={isTxRefreshing}
              isActionDisabled={isMutating || isTxRefreshing}
              filterType={txFilterType}
              onFilterTypeChange={handleFilterTypeChange}
              searchQuery={txSearchQuery}
              onChangeSearch={setTxSearchQuery}
              onSubmitSearch={handleSearchSubmit}
              onClearSearch={handleClearSearch}
              pagination={txPagination}
              onPageChange={handlePageChange}
              onEdit={(id) => {
                setSelectedTransactionId(id);
                openModal("editTransaction");
              }}
              onDelete={(id) =>
                setConfirmDialog({
                  kind: "deleteTransaction",
                  transactionId: id,
                })
              }
              onOpenAddTransaction={() => openModal("transaction")}
              onOpenDateFilter={handleOpenDateFilter}
            />
          </div>

          <div className="flex min-w-0 flex-col lg:col-span-1">
            <MemberList
              members={members}
              currentUserId={user?.data?.id}
              myRole={myRole}
              pendingInvitations={pendingInvitations}
              onOpenInvite={() => setOpenAddMember(true)}
              onRemoveMember={(member) =>
                setConfirmDialog({ kind: "removeMember", member })
              }
              onRevokeInvitation={(invId) => void handleRevokeInvitation(invId)}
              onLeaveGroup={
                !isOwner
                  ? () => setConfirmDialog({ kind: "leaveGroup" })
                  : undefined
              }
              isMutating={isMutating}
            />
          </div>
        </div>
      </div>

      <FloatingActionMenu
        options={floatingMenuOptions}
        open={openFloatingMenu}
        onOpenChange={setOpenFloatingMenu}
        menuAriaLabel="Menu aksi grup"
        mainAriaLabel="Menu aksi grup"
        closeAriaLabel="Tutup menu aksi grup"
        disabled={isMutating}
      />
    </>
  );
}
