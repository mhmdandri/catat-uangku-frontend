"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "../ui/sheet";
import { Button } from "../ui/button";
import { useDeviceStore } from "@/store/useDeviceStore";
import { useBuddyStore } from "@/store/useBuddyStore";
import { useModalStore } from "@/store/useModalStore";
import { Label } from "../ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { LoaderIcon, TrendingDown, TrendingUp } from "lucide-react";
import { Skeleton } from "../ui/skeleton";
import { del, get, post } from "@/lib/axios";
import axios from "axios";
import { CategoryPicker } from "../CategoryPicker";
import { useUser } from "../providers/UserProvider";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import { TransactionPayload } from "@/lib/types/transaction";
import { Category } from "@/lib/types/category";
import {
  canDeleteCategory,
  prepareScopedCategories,
} from "@/lib/categoryHelpers";
import { Account, AccountListResponse, Scope } from "@/lib/types/account";
import ExpenseForm from "./ExpenseForm";
import IncomeForm from "./IncomeForm";
import AddCategoryModal from "../categories/AddCategoryModal";
import DialogDelete from "../DialogDelete";

const createInitialForm = (scope: Scope) => ({
  account: "",
  amount: "",
  title: "",
  description: "",
  date: new Date().toISOString(),
  scope,
});

interface AddTransactionProps {
  open: boolean;
  setForm?: (form: TransactionPayload) => void;
  onClose: () => void;
  onSubmit: () => void;
  scope?: Scope;
  groupId?: string | null;
  isGroupAdmin?: boolean;
}
const AddTransaction = ({
  open,
  onClose,
  onSubmit,
  setForm,
  scope = "personal",
  groupId = null,
  isGroupAdmin = false,
}: AddTransactionProps) => {
  const { isMobile } = useDeviceStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isCategoriesLoading, setIsCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isAccountsLoading, setIsAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const { user, isLoading: isUserLoading } = useUser();
  const transactionModalType = useModalStore(
    (state) => state.modalData.transaction?.type
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [transactionType, setTransactionType] = useState<"expense" | "income">(
    "expense"
  );
  const [selectedCategory, setSelectedCategory] = useState<
    Category | undefined
  >();
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null
  );
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);
  const [formData, setFormData] = useState(() => createInitialForm(scope));
  const userId = user?.data.id;
  const scopedAccounts = useMemo(() => {
    if (scope === "group") {
      if (!groupId) return [];
      return accounts.filter(
        (account) => account.scope === "group" && account.group_id === groupId
      );
    }
    return accounts.filter((account) => account.scope === "personal");
  }, [accounts, groupId, scope]);
  const noUser = !isUserLoading && !userId;
  const scopedAccountsError =
    accountsError ??
    (noUser
      ? "Pengguna tidak ditemukan"
      : scope === "group" && !groupId
        ? "Group tidak ditemukan"
        : null);

  const requestCategories = useCallback(() => {
    const qs =
      scope === "group" && groupId
        ? `?group_id=${encodeURIComponent(groupId)}`
        : "";
    return get<{ data: Category[] }>(`/categories${qs}`);
  }, [groupId, scope]);

  const [reloadCategoriesKey, setReloadCategoriesKey] = useState(0);
  const [reloadAccountsKey, setReloadAccountsKey] = useState(0);

  const retryCategories = useCallback(() => {
    setIsCategoriesLoading(true);
    setCategoriesError(null);
    setReloadCategoriesKey((key) => key + 1);
  }, []);

  const retryAccounts = useCallback(() => {
    setIsAccountsLoading(true);
    setAccountsError(null);
    setReloadAccountsKey((key) => key + 1);
  }, []);

  const [prevOpen, setPrevOpen] = useState(open);
  const [prevModalType, setPrevModalType] = useState(transactionModalType);
  const initialType =
    transactionModalType === "income" || transactionModalType === "expense"
      ? transactionModalType
      : "expense";

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setFormData((prev) => ({ ...prev, scope }));
      setTransactionType(initialType);
      setSelectedCategory(undefined);
      setIsCategoriesLoading(true);
      setCategoriesError(null);
      setIsAccountsLoading(true);
      setAccountsError(null);
      setPrevModalType(transactionModalType);
    } else {
      setShowAddCategory(false);
      setCategoryToDelete(null);
      setIsDeletingCategory(false);
    }
  } else if (open && transactionModalType !== prevModalType) {
    setPrevModalType(transactionModalType);
    setTransactionType(initialType);
    setSelectedCategory(undefined);
  }

  if (
    scopedAccounts.length > 0 &&
    (!formData.account ||
      !scopedAccounts.some((acc) => acc.id === formData.account))
  ) {
    setFormData((prev) => ({ ...prev, account: scopedAccounts[0].id }));
  }

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await requestCategories();
        if (cancelled) return;
        setCategories(res.data ?? []);
      } catch (error) {
        if (cancelled) return;
        if (axios.isAxiosError(error)) {
          console.error(
            "[AddTransaction] Failed to fetch categories:",
            error.message
          );
        }
        setCategories([]);
        setCategoriesError("Gagal memuat kategori");
      } finally {
        if (!cancelled) setIsCategoriesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, reloadCategoriesKey, requestCategories]);

  useEffect(() => {
    if (!open || isUserLoading || !userId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await get<AccountListResponse>(`/accounts/user/${userId}`);
        if (cancelled) return;
        setAccounts(res.data ?? []);
      } catch (error) {
        if (cancelled) return;
        if (axios.isAxiosError(error)) {
          console.error(
            "[AddTransaction] Failed to fetch accounts:",
            error.message
          );
        }
        setAccounts([]);
        setAccountsError("Gagal memuat akun");
      } finally {
        if (!cancelled) setIsAccountsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isUserLoading, open, reloadAccountsKey, userId]);

  useEffect(() => {
    if (selectedCategory && setForm) {
      setForm({
        ...formData,
        type: transactionType,
        category_id: selectedCategory.id,
        account_id: formData.account,
        total_amount: Number(formData.amount),
        ...(scope === "group" && groupId ? { group_id: groupId } : {}),
      } as TransactionPayload);
    }
  }, [formData, groupId, scope, selectedCategory, setForm, transactionType]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleCategorySelect = (category: Category) => {
    setSelectedCategory(category);
  };

  const handleTypeChange = (type: "expense" | "income") => {
    setTransactionType(type);
    setSelectedCategory(undefined);
  };

  const handleOpenAddCategory = useCallback(() => {
    setShowAddCategory(true);
  }, []);

  const handleCategoryCreated = useCallback(
    (category: Category) => {
      setCategories((prev) => [
        category,
        ...prev.filter((item) => item.id !== category.id),
      ]);
      setSelectedCategory(category);
      setTransactionType(category.type);
      setShowAddCategory(false);
    },
    []
  );

  const currentUserId = user?.data.id;

  const checkCanDeleteCategory = useCallback(
    (category: Category) =>
      canDeleteCategory(category, {
        userId: currentUserId,
        scope,
        groupId,
        isGroupAdmin,
      }),
    [currentUserId, groupId, isGroupAdmin, scope]
  );

  const handleConfirmDeleteCategory = useCallback(async () => {
    if (!categoryToDelete || isDeletingCategory) return;
    setIsDeletingCategory(true);
    try {
      const qs = categoryToDelete.group_id
        ? `?group_id=${encodeURIComponent(categoryToDelete.group_id)}`
        : "";
      await del(`/categories/${categoryToDelete.id}${qs}`);
      setCategories((prev) =>
        prev.filter((item) => item.id !== categoryToDelete.id)
      );
      setSelectedCategory((prev) =>
        prev?.id === categoryToDelete.id ? undefined : prev
      );
      toastSuccess("Kategori berhasil dihapus");
      setCategoryToDelete(null);
    } catch (error) {
      toastError(
        getFriendlyErrorMessage(error, {
          context: "category",
          fallback: "Gagal menghapus kategori. Silakan coba lagi.",
        })
      );
    } finally {
      setIsDeletingCategory(false);
    }
  }, [categoryToDelete, isDeletingCategory]);

  const { categories: filteredCategories } = useMemo(
    () =>
      prepareScopedCategories(categories, {
        type: transactionType,
        scope,
        groupId,
        userId: currentUserId,
      }),
    [categories, currentUserId, groupId, scope, transactionType]
  );

  const effectiveAccountsLoading = noUser ? false : isAccountsLoading;
  const isInitialDataLoading = effectiveAccountsLoading || isCategoriesLoading;
  const isFormBlocked =
    isInitialDataLoading ||
    isSubmitting ||
    !!scopedAccountsError ||
    !!categoriesError ||
    scopedAccounts.length === 0;
  const isAccountFieldDisabled =
    effectiveAccountsLoading ||
    !!scopedAccountsError ||
    isSubmitting ||
    scopedAccounts.length === 0;

  const renderFetchError = (message: string, onRetry: () => void) => (
    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
      <p>{message}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onRetry}
        className="mt-2"
      >
        Coba lagi
      </Button>
    </div>
  );

  const renderCategoryContent = () => {
    if (isCategoriesLoading) {
      return (
        <div className="space-y-3">
          <Skeleton className="h-9 w-full" />
          <div className="grid grid-cols-3 gap-2">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-border bg-background p-2"
              >
                <div className="flex flex-col items-center gap-2">
                  <Skeleton className="h-9 w-9 rounded-lg" />
                  <Skeleton className="h-3 w-14" />
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    if (categoriesError) {
      return renderFetchError(categoriesError, retryCategories);
    }
    return (
      <CategoryPicker
        selectedCategory={selectedCategory}
        onSelectCategory={handleCategorySelect}
        data={filteredCategories}
        type={transactionType}
        onAddNew={handleOpenAddCategory}
        canDeleteCategory={checkCanDeleteCategory}
        onDeleteCategory={setCategoryToDelete}
        initialVisibleCount={3}
      />
    );
  };

  const resetForm = useCallback(() => {
    setFormData(createInitialForm(scope));
    setSelectedCategory(undefined);
    setTransactionType("expense");
  }, [scope]);

  const handleSubmit = async () => {
    if (isFormBlocked) return;
    if (!selectedCategory?.id) {
      toastError("Kategori wajib dipilih");
      return;
    }
    if (scope === "group" && !groupId) {
      toastError("Group tidak ditemukan");
      return;
    }
    if (!formData.account) {
      toastError("Akun wajib dipilih");
      return;
    }
    if (scopedAccounts.length > 0) {
      const isValidAccount = scopedAccounts.some(
        (account) => account.id === formData.account
      );
      if (!isValidAccount) {
        toastError("Akun tidak sesuai dengan scope transaksi");
        return;
      }
    }
    const payload: TransactionPayload = {
      category_id: selectedCategory?.id ?? "",
      date: formData.date,
      title: formData.title,
      account_id: formData.account,
      type: transactionType,
      total_amount: Number(formData.amount),
      scope: formData.scope,
      description: formData.description,
    };
    if (scope === "group") {
      payload.group_id = groupId;
    }
    console.debug("[AddTransaction] Submitting transaction", {
      type: transactionType,
      scope: formData.scope,
    });
    setIsSubmitting(true);
    try {
      await post<TransactionPayload>("/transactions", payload);
      const isIncome = transactionType === "income";
      const amountValue = Math.round(Number(formData.amount || 0));
      const shortAmount =
        amountValue >= 1_000_000
          ? `${(amountValue / 1_000_000).toFixed(1).replace(/\.0$/, "")}jt`
          : amountValue >= 1_000
            ? `${Math.round(amountValue / 1_000)}rb`
            : `${amountValue}`;
      const incomeLines = [
        `Yeay! Pemasukan +Rp${shortAmount} tercatat. Arus kas makin sehat!`,
        `Mantap! +Rp${shortAmount} masuk dompet. Jangan lupa sisihkan sedikit ya!`,
        `Keren! Pemasukan +Rp${shortAmount} berhasil disimpan.`,
      ];
      const expenseLines = [
        `Pengeluaran -Rp${shortAmount} tercatat. Tetap pantau anggaranmu ya!`,
        `Oke, -Rp${shortAmount} sudah dicatat. Pastikan masih sesuai rencana!`,
        `Catatan masuk: -Rp${shortAmount}. Tetap bijak atur pengeluaran ya!`,
      ];
      const pickLine = (lines: string[]) =>
        lines[Math.floor(Math.random() * lines.length)];
      useBuddyStore.getState().triggerReaction({
        type: isIncome ? "income" : "expense",
        tag: isIncome ? "Pemasukan Masuk" : "Pengeluaran Tercatat",
        message: isIncome ? pickLine(incomeLines) : pickLine(expenseLines),
        burstType: isIncome ? "income" : "expense",
        burstLabel: `${isIncome ? "+" : "-"}Rp${shortAmount}`,
        durationMs: 2600,
      });
      toastSuccess("Berhasil membuat transaksi");
      resetForm();
      onClose();
      onSubmit();
    } catch (error) {
      toastError(
        getFriendlyErrorMessage(error, {
          context: "transaction",
          fallback:
            "Gagal membuat transaksi. Periksa kembali data yang dimasukkan.",
        })
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <AddCategoryModal
        open={showAddCategory}
        onClose={() => setShowAddCategory(false)}
        onCreated={handleCategoryCreated}
        defaultType={transactionType}
        scope={scope}
        groupId={groupId}
      />
      <DialogDelete
        open={Boolean(categoryToDelete)}
        title="Hapus kategori?"
        description={
          categoryToDelete
            ? `Apakah Anda yakin ingin menghapus kategori "${categoryToDelete.name}"? Kategori yang sudah digunakan pada transaksi tidak dapat dihapus.`
            : undefined
        }
        onClose={() => {
          if (!isDeletingCategory) setCategoryToDelete(null);
        }}
        onDelete={() => void handleConfirmDeleteCategory()}
        isLoading={isDeletingCategory}
      />
      <Sheet
        open={open}
        onOpenChange={(isOpen) => {
          if (!isOpen && !isSubmitting) {
            resetForm();
            onClose();
          }
        }}
      >
        <SheetContent
          side={isMobile ? "bottom" : "right"}
          className={[
            "flex flex-col p-0",
            isMobile ? "h-[90vh]" : "h-screen",
          ].join(" ")}
        >
          <SheetHeader>
            <SheetTitle>Buat transaksi baru</SheetTitle>
            <SheetDescription>
              Isi detail transaksi kamu di form berikut dan simpan untuk
              menambahkannya
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 min-h-0 overflow-y-auto px-4">
            <div className="grid flex-1 auto-rows-min gap-5 sm:gap-6">
              <div className="grid gap-3">
                <Label>Jenis Transaksi</Label>
                <div className="w-full">
                  <Tabs
                    value={transactionType}
                    onValueChange={(value) =>
                      handleTypeChange(value as "expense" | "income")
                    }
                    className="w-full"
                  >
                    <TabsList className="w-full grid grid-cols-2">
                      <TabsTrigger
                        value="expense"
                        data-guide-target="transaction-tab-expense"
                        className="w-full flex gap-4 items-center self-center"
                        disabled={isSubmitting}
                      >
                        <TrendingDown className="text-red-500" />
                        Pengeluaran
                      </TabsTrigger>
                      <TabsTrigger
                        value="income"
                        data-guide-target="transaction-tab-income"
                        className="w-full flex gap-4 items-center self-center"
                        disabled={isSubmitting}
                      >
                        <TrendingUp className="text-green-500" />
                        Pemasukan
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent
                      value="expense"
                      data-guide-target="transaction-fields"
                      className="my-2 space-y-3"
                    >
                      <ExpenseForm
                        isAccountsLoading={effectiveAccountsLoading}
                        accountsError={scopedAccountsError}
                        isAccountFieldDisabled={isAccountFieldDisabled}
                        formData={formData}
                        isSubmitting={isSubmitting}
                        fetchAccounts={retryAccounts}
                        handleInputChange={handleInputChange}
                        renderCategoryContent={renderCategoryContent}
                        accounts={scopedAccounts}
                        renderFetchError={renderFetchError}
                      />
                    </TabsContent>
                    <TabsContent
                      value="income"
                      data-guide-target="transaction-fields"
                      className="my-2 space-y-3"
                    >
                      <IncomeForm
                        accounts={scopedAccounts}
                        isAccountsLoading={effectiveAccountsLoading}
                        accountsError={scopedAccountsError}
                        isAccountFieldDisabled={isAccountFieldDisabled}
                        formData={formData}
                        isSubmitting={isSubmitting}
                        fetchAccounts={retryAccounts}
                        handleInputChange={handleInputChange}
                        renderCategoryContent={renderCategoryContent}
                        renderFetchError={renderFetchError}
                      />
                    </TabsContent>
                  </Tabs>
                </div>
              </div>
            </div>
          </div>
          <SheetFooter className="flex gap-2 flex-col">
            <Button
              onClick={handleSubmit}
              data-guide-target="transaction-save"
              className="w-full sm:w-auto"
              disabled={isFormBlocked}
            >
              {isSubmitting && <LoaderIcon className="h-4 w-4 animate-spin" />}
              Save changes
            </Button>
            <SheetClose asChild>
              <Button
                variant="outline"
                className="w-full sm:w-auto"
                disabled={isSubmitting}
              >
                Close
              </Button>
            </SheetClose>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default AddTransaction;
