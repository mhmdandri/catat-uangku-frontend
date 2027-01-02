"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, LoaderIcon } from "lucide-react";
import { get, post, put } from "@/lib/axios";
import { formatMoney } from "@/lib/accountHelpers";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import type { Account, AccountListResponse } from "@/lib/types/account";
import type { Category } from "@/lib/types/category";
import type { Group, GroupListResponse } from "@/lib/types/group";
import type { TransferRequest, TransferResponse } from "@/lib/types/transfer";
import { useUser } from "../providers/UserProvider";
import { useBuddyStore } from "@/store/useBuddyStore";
import { Button } from "../ui/button";
import { AccountLogo } from "../ui/AccountLogo";
import CategoryIcon from "../ui/CategoryIcon";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { CurrencyInput } from "../ui/CurrencyInput";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Skeleton } from "../ui/skeleton";
import { Textarea } from "../ui/textarea";

export interface TransferFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultFromAccountId?: string;
  defaultToAccountId?: string;
  editTransactionId?: string | null;
}

const stripTransferTitleSuffix = (rawTitle: string): string => {
  return rawTitle
    .trim()
    .replace(/\s*\(Transfer (Out|In)\)\s*$/i, "")
    .trim();
};

const extractTransferUserDescription = (rawDesc?: string | null): string => {
  if (!rawDesc) return "";
  const trimmed = rawDesc.trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("transfer ke ") || lower.startsWith("transfer dari ")) {
    return "";
  }
  const suffixMatch = trimmed.match(/\s*\(Transfer (ke|dari) [^)]+\)\s*$/i);
  if (suffixMatch && suffixMatch.index !== undefined) {
    return trimmed.slice(0, suffixMatch.index).trim();
  }
  return trimmed;
};

const getTodayDateInput = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const toIsoDateTime = (dateInput: string): string => {
  if (!dateInput) return new Date().toISOString();
  if (dateInput === getTodayDateInput()) {
    return new Date().toISOString();
  }
  const parsed = new Date(`${dateInput}T12:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toISOString();
  }
  return parsed.toISOString();
};

const findDefaultTransferCategory = (
  categories: Category[],
  userId: string | undefined,
  fromAccount?: Account,
  toAccount?: Account
): Category | undefined => {
  const transferMatches = categories.filter(
    (cat) => cat.name.trim().toLowerCase() === "transfer"
  );
  if (transferMatches.length === 0) return undefined;

  const personalMatch = transferMatches.find(
    (cat) => !cat.group_id && !!userId && cat.owner_user_id === userId
  );
  if (personalMatch) return personalMatch;

  const allowedGroupIds = new Set(
    [fromAccount?.group_id, toAccount?.group_id].filter(Boolean) as string[]
  );
  if (allowedGroupIds.size > 0) {
    const groupMatch = transferMatches.find(
      (cat) => !!cat.group_id && allowedGroupIds.has(cat.group_id)
    );
    if (groupMatch) return groupMatch;
  }

  return transferMatches.find((cat) => !cat.group_id && !cat.owner_user_id);
};

const TransferForm: React.FC<TransferFormProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultFromAccountId,
  defaultToAccountId,
  editTransactionId,
}) => {
  const isEditMode = Boolean(editTransactionId);
  const { user, isLoading: isUserLoading } = useUser();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);

  const [isLoadingData, setIsLoadingData] = useState(isOpen);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [fromAccountId, setFromAccountId] = useState(
    defaultFromAccountId ?? ""
  );
  const [toAccountId, setToAccountId] = useState(defaultToAccountId ?? "");
  const [existingCategoryId, setExistingCategoryId] = useState<string | null>(
    null
  );
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(getTodayDateInput);
  const userId = user?.data.id;
  const editId = editTransactionId ?? null;

  const resetForm = useCallback(() => {
    setFromAccountId(defaultFromAccountId ?? "");
    setToAccountId(defaultToAccountId ?? "");
    setExistingCategoryId(null);
    setTitle("");
    setAmount("");
    setDescription("");
    setDate(getTodayDateInput());
    setSubmitError(null);
  }, [defaultFromAccountId, defaultToAccountId]);

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [prevEditId, setPrevEditId] = useState<string | null>(editId);
  if (isOpen !== prevIsOpen || (isOpen && editId !== prevEditId)) {
    setPrevIsOpen(isOpen);
    setPrevEditId(editId);
    if (isOpen) {
      resetForm();
      setIsLoadingData(true);
      setLoadError(null);
    }
  }

  const retryFetch = useCallback(() => {
    setIsLoadingData(true);
    setLoadError(null);
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    if (!isOpen || isUserLoading || !userId) return;
    let cancelled = false;
    (async () => {
      try {
        const [accRes, catRes, grpRes, transferDetail] = await Promise.all([
          get<AccountListResponse>(`/accounts/user/${userId}`),
          get<{ data: Category[] }>("/categories").catch(() => ({
            data: [] as Category[],
          })),
          get<GroupListResponse>(`/groups/user/${userId}`).catch(() => ({
            data: [] as Group[],
          })),
          editId
            ? get<TransferResponse>(`/transactions/transfer/${editId}`)
            : Promise.resolve(null),
        ]);
        if (cancelled) return;

        const existingFromId =
          transferDetail?.expense_transaction?.transaction_lines?.[0]
            ?.account_id ?? "";
        const existingToId =
          transferDetail?.income_transaction?.transaction_lines?.[0]
            ?.account_id ?? "";

        const selectableAccounts = (accRes.data ?? []).filter(
          (acc) =>
            acc.is_active ||
            acc.id === existingFromId ||
            acc.id === existingToId
        );
        setAccounts(selectableAccounts);
        setCategories(catRes.data ?? []);
        setGroups(grpRes.data ?? []);

        if (transferDetail) {
          const expTx = transferDetail.expense_transaction;
          setFromAccountId(existingFromId);
          setToAccountId(existingToId);
          setExistingCategoryId(expTx.category_id ?? null);
          setTitle(stripTransferTitleSuffix(expTx.title ?? ""));
          setAmount(String(Math.abs(expTx.total_amount ?? 0)));
          setDate(expTx.date || getTodayDateInput());
          setDescription(extractTransferUserDescription(expTx.description));
        }
      } catch (error) {
        if (cancelled) return;
        setLoadError(
          getFriendlyErrorMessage(error, {
            context: "transfer",
            fallback: editId
              ? "Gagal memuat detail transfer. Pastikan Anda memiliki akses ke kedua rekening transfer ini."
              : "Gagal memuat data rekening dan kategori. Silakan coba lagi.",
          })
        );
      } finally {
        if (!cancelled) setIsLoadingData(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editId, isOpen, isUserLoading, reloadKey, userId]);

  const effectiveLoadError =
    loadError ?? (!isUserLoading && !userId ? "Pengguna tidak ditemukan" : null);

  const groupNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const grp of groups) {
      map[grp.id] = grp.name;
    }
    return map;
  }, [groups]);

  const fromAccount = useMemo(
    () => accounts.find((acc) => acc.id === fromAccountId),
    [accounts, fromAccountId]
  );

  const toAccount = useMemo(
    () => accounts.find((acc) => acc.id === toAccountId),
    [accounts, toAccountId]
  );

  const destinationAccounts = useMemo(
    () => accounts.filter((acc) => acc.id !== fromAccountId),
    [accounts, fromAccountId]
  );

  const defaultTransferCategory = useMemo(
    () =>
      findDefaultTransferCategory(
        categories,
        userId,
        fromAccount,
        toAccount
      ),
    [categories, fromAccount, toAccount, userId]
  );

  const formatAccountOptionLabel = useCallback(
    (acc: Account) => {
      const scopeLabel =
        acc.scope === "group"
          ? groupNameMap[acc.group_id ?? ""] ?? "Grup"
          : "Pribadi";
      const balanceFormatted = formatMoney(
        acc.balance ?? 0,
        acc.currency || "IDR"
      );
      return `${acc.name} (${scopeLabel}) — ${balanceFormatted}`;
    },
    [groupNameMap]
  );

  const handleFromAccountChange = (value: string) => {
    setFromAccountId(value);
    if (value === toAccountId) {
      setToAccountId("");
    }
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isLoadingData) return;
    setSubmitError(null);

    const trimmedTitle = title.trim();
    const numericAmount = Number(amount);

    if (!fromAccountId || !toAccountId || !trimmedTitle || !amount) {
      const msg = "Field wajib diisi";
      setSubmitError(msg);
      toastError(msg);
      return;
    }

    if (fromAccountId === toAccountId) {
      const msg = "Akun asal dan tujuan tidak boleh sama";
      setSubmitError(msg);
      toastError(msg);
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      const msg = "Jumlah harus lebih dari 0";
      setSubmitError(msg);
      toastError(msg);
      return;
    }

    const resolvedCategoryId = isEditMode
      ? existingCategoryId ?? defaultTransferCategory?.id
      : defaultTransferCategory?.id;

    const payload: TransferRequest = {
      from_account_id: fromAccountId,
      to_account_id: toAccountId,
      ...(resolvedCategoryId ? { category_id: resolvedCategoryId } : {}),
      title: trimmedTitle,
      total_amount: numericAmount,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(date ? { date: toIsoDateTime(date) } : {}),
    };

    setIsSubmitting(true);
    try {
      if (isEditMode && editId) {
        await put<TransferResponse, TransferRequest>(
          `/transactions/transfer/${editId}`,
          payload
        );
        toastSuccess("Transfer berhasil diperbarui (Transfer Out & In tersinkron)");
      } else {
        await post<TransferResponse, TransferRequest>(
          "/transactions/transfer",
          payload
        );
        const shortAmount =
          numericAmount >= 1_000_000
            ? `${(numericAmount / 1_000_000).toFixed(1).replace(/\.0$/, "")}jt`
            : numericAmount >= 1_000
              ? `${Math.round(numericAmount / 1_000)}rb`
              : `${Math.round(numericAmount)}`;
        useBuddyStore.getState().triggerReaction({
          type: "transfer",
          tag: "Transfer Berhasil",
          message: `Transfer Rp${shortAmount} antar rekening berhasil dicatat!`,
          burstType: "transfer",
          burstLabel: `⇄ Rp${shortAmount}`,
          durationMs: 2600,
        });
        toastSuccess("Transfer berhasil");
      }
      resetForm();
      onClose();
      onSuccess?.();
    } catch (error) {
      const friendly = getFriendlyErrorMessage(error, {
        context: "transfer",
        fallback: isEditMode
          ? "Gagal memperbarui transfer. Silakan coba lagi."
          : "Gagal melakukan transfer. Silakan coba lagi.",
      });
      setSubmitError(friendly);
      toastError(friendly);
    } finally {
      setIsSubmitting(false);
    }
  };

  const hasEnoughAccounts = accounts.length >= 2;

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) {
          onClose();
        }
      }}
    >
      <DialogContent className="flex h-dvh max-h-dvh w-full max-w-none flex-col gap-0 rounded-none p-0 sm:h-auto sm:max-h-[90vh] sm:max-w-lg sm:rounded-xl">
        <DialogHeader className="border-b border-border px-5 py-4 text-left">
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-emerald-600" />
            {isEditMode ? "Edit Transfer Antar Rekening" : "Transfer Antar Rekening"}
          </DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Perubahan akan otomatis memperbarui transaksi Transfer Out dan Transfer In secara bersamaan."
              : "Pindahkan saldo antar rekening pribadi maupun grup yang dapat Anda akses."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 min-h-0 flex-col"
        >
          <div
            data-guide-target="transfer-fields"
            className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
          >
            {isLoadingData ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : effectiveLoadError ? (
              <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-900 p-4 text-sm text-red-600 dark:text-red-400">
                <p>{effectiveLoadError}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={retryFetch}
                  className="mt-3"
                >
                  Coba lagi
                </Button>
              </div>
            ) : (
              <>
                {!hasEnoughAccounts && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 p-3 text-xs text-amber-700 dark:text-amber-300">
                    Minimal diperlukan 2 rekening aktif untuk melakukan transfer.
                  </div>
                )}

                <div className="grid gap-2">
                  <Label htmlFor="transfer-from-account">Akun Asal</Label>
                  <Select
                    value={fromAccountId}
                    onValueChange={handleFromAccountChange}
                    disabled={isSubmitting || !hasEnoughAccounts}
                  >
                    <SelectTrigger
                      id="transfer-from-account"
                      className="w-full"
                    >
                      <SelectValue placeholder="Pilih akun asal" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          <span className="inline-flex items-center gap-2">
                            <AccountLogo
                              type={acc.type}
                              providerCode={acc.provider_code}
                              size="xs"
                            />
                            <span>{formatAccountOptionLabel(acc)}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="transfer-to-account">Akun Tujuan</Label>
                  <Select
                    value={toAccountId}
                    onValueChange={(value) => {
                      setToAccountId(value);
                      setSubmitError(null);
                    }}
                    disabled={isSubmitting || !hasEnoughAccounts}
                  >
                    <SelectTrigger id="transfer-to-account" className="w-full">
                      <SelectValue placeholder="Pilih akun tujuan" />
                    </SelectTrigger>
                    <SelectContent>
                      {destinationAccounts.map((acc) => (
                        <SelectItem key={acc.id} value={acc.id}>
                          <span className="inline-flex items-center gap-2">
                            <AccountLogo
                              type={acc.type}
                              providerCode={acc.provider_code}
                              size="xs"
                            />
                            <span>{formatAccountOptionLabel(acc)}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-muted/40 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CategoryIcon
                      iconName={
                        defaultTransferCategory?.icon ?? "ArrowRightLeft"
                      }
                      color={defaultTransferCategory?.color ?? "#10B981"}
                      size={16}
                      showBackground={false}
                      className="shrink-0"
                    />
                    <span className="truncate text-sm font-medium text-foreground">
                      Kategori: {defaultTransferCategory?.name ?? "Transfer"}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    Otomatis
                  </span>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="transfer-title">Judul</Label>
                  <Input
                    id="transfer-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setSubmitError(null);
                    }}
                    placeholder="cth: Tarikan Tunai / Setor Kas Grup"
                    disabled={isSubmitting}
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="transfer-amount">Jumlah</Label>
                    <CurrencyInput
                      id="transfer-amount"
                      value={amount}
                      onValueChange={(val) => {
                        setAmount(val);
                        setSubmitError(null);
                      }}
                      currency={
                        fromAccount?.currency || toAccount?.currency || "IDR"
                      }
                      placeholder={
                        (fromAccount?.currency || toAccount?.currency || "IDR") ===
                        "IDR"
                          ? "500.000"
                          : "500,000"
                      }
                      disabled={isSubmitting}
                      required
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="transfer-date">Tanggal</Label>
                    <Input
                      id="transfer-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="transfer-description">
                    Deskripsi <span className="text-muted-foreground">(opsional)</span>
                  </Label>
                  <Textarea
                    id="transfer-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Catatan tambahan untuk transfer ini"
                    rows={3}
                    disabled={isSubmitting}
                  />
                </div>

                {submitError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-900 px-3 py-2 text-sm text-red-600 dark:text-red-400">
                    {submitError}
                  </p>
                )}
              </>
            )}
          </div>

          <DialogFooter className="border-t border-border px-5 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto"
            >
              Batal
            </Button>
            <Button
              type="submit"
              data-guide-target="transfer-submit"
              disabled={
                isSubmitting || isLoadingData || !!effectiveLoadError || !hasEnoughAccounts
              }
              className="w-full sm:w-auto bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isSubmitting && <LoaderIcon className="h-4 w-4 animate-spin" />}
              {isSubmitting
                ? "Memproses..."
                : isEditMode
                  ? "Simpan Perubahan"
                  : "Kirim Transfer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TransferForm;
