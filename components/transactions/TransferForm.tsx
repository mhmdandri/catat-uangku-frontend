"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { ArrowRightLeft, LoaderIcon } from "lucide-react";
import { get, post } from "@/lib/axios";
import { formatMoney } from "@/lib/accountHelpers";
import { toastError, toastSuccess } from "@/lib/toast";
import type { Account, AccountListResponse } from "@/lib/types/account";
import type { Category } from "@/lib/types/category";
import type { Group, GroupListResponse } from "@/lib/types/group";
import type { TransferRequest, TransferResponse } from "@/lib/types/transfer";
import { useUser } from "../providers/UserProvider";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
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
}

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

const isCategoryAllowedForTransfer = (
  category: Category,
  userId: string | undefined,
  fromAccount?: Account,
  toAccount?: Account
): boolean => {
  if (!category.group_id && !category.owner_user_id) {
    return true;
  }
  if (!category.group_id && category.owner_user_id) {
    return !!userId && category.owner_user_id === userId;
  }
  if (category.group_id) {
    return (
      (!!fromAccount?.group_id && category.group_id === fromAccount.group_id) ||
      (!!toAccount?.group_id && category.group_id === toAccount.group_id)
    );
  }
  return false;
};

const mapTransferErrorMessage = (rawMessage: string): string => {
  const lower = rawMessage.toLowerCase();
  if (lower.includes("kategori") || lower.includes("category")) {
    return "Kategori tidak dapat digunakan untuk transfer ini";
  }
  if (
    lower.includes("akses") ||
    lower.includes("forbidden") ||
    lower.includes("member")
  ) {
    return "Anda tidak memiliki akses ke akun grup ini";
  }
  if (lower.includes("tidak aktif")) {
    return "Akun tidak aktif";
  }
  return rawMessage || "Gagal melakukan transfer";
};

const TransferForm: React.FC<TransferFormProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultFromAccountId,
  defaultToAccountId,
}) => {
  const { user, isLoading: isUserLoading } = useUser();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [fromAccountId, setFromAccountId] = useState(
    defaultFromAccountId ?? ""
  );
  const [toAccountId, setToAccountId] = useState(defaultToAccountId ?? "");
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(getTodayDateInput);

  const resetForm = useCallback(() => {
    setFromAccountId(defaultFromAccountId ?? "");
    setToAccountId(defaultToAccountId ?? "");
    setCategoryId("");
    setTitle("");
    setAmount("");
    setDescription("");
    setDate(getTodayDateInput());
    setSubmitError(null);
  }, [defaultFromAccountId, defaultToAccountId]);

  const fetchFormData = useCallback(async () => {
    if (isUserLoading) return;
    if (!user?.data.id) {
      setLoadError("Pengguna tidak ditemukan");
      return;
    }

    setIsLoadingData(true);
    setLoadError(null);
    try {
      const [accRes, catRes, grpRes] = await Promise.all([
        get<AccountListResponse>(`/accounts/user/${user.data.id}`),
        get<{ data: Category[] }>("/categories"),
        get<GroupListResponse>(`/groups/user/${user.data.id}`).catch(() => ({
          data: [] as Group[],
        })),
      ]);

      const activeAccounts = (accRes.data ?? []).filter((acc) => acc.is_active);
      setAccounts(activeAccounts);
      setCategories(catRes.data ?? []);
      setGroups(grpRes.data ?? []);
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string })?.error ??
          "Gagal memuat data akun dan kategori"
        : "Gagal memuat data akun dan kategori";
      setLoadError(message);
    } finally {
      setIsLoadingData(false);
    }
  }, [isUserLoading, user?.data.id]);

  useEffect(() => {
    if (!isOpen) return;
    resetForm();
    void fetchFormData();
  }, [isOpen, resetForm, fetchFormData]);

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

  const accessibleCategories = useMemo(
    () =>
      categories.filter((cat) =>
        isCategoryAllowedForTransfer(cat, user?.data.id, fromAccount, toAccount)
      ),
    [categories, fromAccount, toAccount, user?.data.id]
  );

  useEffect(() => {
    if (
      categoryId &&
      !accessibleCategories.some((cat) => cat.id === categoryId)
    ) {
      setCategoryId("");
    }
  }, [accessibleCategories, categoryId]);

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

  const formatCategoryOptionLabel = useCallback(
    (cat: Category) => {
      if (cat.group_id) {
        const groupName = groupNameMap[cat.group_id] ?? "Grup";
        return `${cat.name} (${groupName})`;
      }
      if (cat.owner_user_id) {
        return `${cat.name} (Pribadi)`;
      }
      return `${cat.name} (Umum)`;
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

    if (!fromAccountId || !toAccountId || !categoryId || !trimmedTitle || !amount) {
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

    const payload: TransferRequest = {
      from_account_id: fromAccountId,
      to_account_id: toAccountId,
      category_id: categoryId,
      title: trimmedTitle,
      total_amount: numericAmount,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(date ? { date: toIsoDateTime(date) } : {}),
    };

    setIsSubmitting(true);
    try {
      await post<TransferResponse, TransferRequest>(
        "/transactions/transfer",
        payload
      );
      toastSuccess("Transfer berhasil");
      resetForm();
      onClose();
      onSuccess?.();
    } catch (error) {
      const rawMessage = axios.isAxiosError(error)
        ? (error.response?.data as { error?: string; message?: string })
            ?.error ||
          (error.response?.data as { error?: string; message?: string })
            ?.message ||
          error.message
        : "Gagal melakukan transfer";
      const friendly = mapTransferErrorMessage(rawMessage);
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
            Transfer Antar Rekening
          </DialogTitle>
          <DialogDescription>
            Pindahkan saldo antar rekening pribadi maupun grup yang dapat Anda
            akses.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 min-h-0 flex-col"
        >
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {isLoadingData ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : loadError ? (
              <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-900 p-4 text-sm text-red-600 dark:text-red-400">
                <p>{loadError}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void fetchFormData()}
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
                          {formatAccountOptionLabel(acc)}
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
                          {formatAccountOptionLabel(acc)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="transfer-category">Kategori</Label>
                  <Select
                    value={categoryId}
                    onValueChange={(value) => {
                      setCategoryId(value);
                      setSubmitError(null);
                    }}
                    disabled={isSubmitting || accessibleCategories.length === 0}
                  >
                    <SelectTrigger id="transfer-category" className="w-full">
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      {accessibleCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {formatCategoryOptionLabel(cat)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                    <Input
                      id="transfer-amount"
                      type="number"
                      min={1}
                      step="any"
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value);
                        setSubmitError(null);
                      }}
                      placeholder="500000"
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
              disabled={
                isSubmitting || isLoadingData || !!loadError || !hasEnoughAccounts
              }
              className="w-full sm:w-auto bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isSubmitting && <LoaderIcon className="h-4 w-4 animate-spin" />}
              {isSubmitting ? "Memproses..." : "Kirim Transfer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TransferForm;
