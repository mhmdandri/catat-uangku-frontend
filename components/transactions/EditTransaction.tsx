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
import { Label } from "../ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { LoaderIcon, TrendingDown, TrendingUp } from "lucide-react";
import { Skeleton } from "../ui/skeleton";
import { del, get, put } from "@/lib/axios";
import axios from "axios";
import { CategoryPicker } from "../CategoryPicker";
import { useUser } from "../providers/UserProvider";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import type {
  Transaction,
  TransactionPayload,
  TransactionType,
} from "@/lib/types/transaction";
import type { Category } from "@/lib/types/category";
import {
  canDeleteCategory,
  prepareScopedCategories,
} from "@/lib/categoryHelpers";
import type { Account, AccountListResponse } from "@/lib/types/account";
import ExpenseForm from "./ExpenseForm";
import IncomeForm from "./IncomeForm";
import TransferForm from "./TransferForm";
import AddCategoryModal from "../categories/AddCategoryModal";
import DialogDelete from "../DialogDelete";

const buildInitialForm = (transaction?: Transaction | null) => ({
  account: transaction?.transaction_lines?.[0]?.account_id ?? "",
  amount: transaction ? String(Math.abs(transaction.total_amount ?? 0)) : "",
  title: transaction?.title ?? "",
  description: transaction?.description ?? "",
  date: transaction?.date ?? new Date().toISOString(),
  scope: transaction?.scope ?? "personal",
});

const buildFallbackCategory = (transaction: Transaction): Category => ({
  id: transaction.category_id,
  group_id: transaction.group_id ?? null,
  owner_user_id: null,
  name: transaction.category?.name ?? "Kategori",
  type: transaction.type,
  color: transaction.category?.color ?? undefined,
  icon: transaction.category?.icon ?? "Circle",
});

interface EditTransactionProps {
  open: boolean;
  transaction?: Transaction | null;
  onClose: () => void;
  onSubmit: () => void;
  isGroupAdmin?: boolean;
}

const EditRegularTransaction = ({
  open,
  transaction,
  onClose,
  onSubmit,
  isGroupAdmin = false,
}: EditTransactionProps) => {
  const { isMobile } = useDeviceStore();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isCategoriesLoading, setIsCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isAccountsLoading, setIsAccountsLoading] = useState(true);
  const [accountsError, setAccountsError] = useState<string | null>(null);
  const { user, isLoading: isUserLoading } = useUser();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [transactionType, setTransactionType] = useState<TransactionType>(
    transaction?.type ?? "expense"
  );
  const [selectedCategory, setSelectedCategory] = useState<
    Category | undefined
  >(() => (transaction ? buildFallbackCategory(transaction) : undefined));
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null
  );
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);
  const [formData, setFormData] = useState(() => buildInitialForm(transaction));
  const [groupId, setGroupId] = useState<string | null>(
    transaction?.group_id ?? null
  );
  const scopedAccounts = useMemo(() => {
    if (!transaction) return accounts;
    if (formData.scope === "group") {
      if (!groupId) return [];
      return accounts.filter(
        (account) => account.scope === "group" && account.group_id === groupId
      );
    }
    return accounts.filter((account) => account.scope === "personal");
  }, [accounts, formData.scope, groupId, transaction]);

  const activeScope = transaction?.scope ?? formData.scope;
  const activeGroupId = transaction?.group_id ?? groupId;

  const requestCategories = useCallback(() => {
    const qs =
      activeScope === "group" && activeGroupId
        ? `?group_id=${encodeURIComponent(activeGroupId)}`
        : "";
    return get<{ data: Category[] }>(`/categories${qs}`);
  }, [activeGroupId, activeScope]);

  const userId = user?.data.id;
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
  const [prevTransaction, setPrevTransaction] = useState(transaction);

  if (open !== prevOpen || (open && transaction !== prevTransaction)) {
    setPrevOpen(open);
    setPrevTransaction(transaction);
    if (open) {
      if (!transaction) {
        setFormData(buildInitialForm());
        setSelectedCategory(undefined);
        setTransactionType("expense");
        setGroupId(null);
      } else {
        setFormData(buildInitialForm(transaction));
        setTransactionType(transaction.type);
        setSelectedCategory(buildFallbackCategory(transaction));
        setGroupId(transaction.group_id ?? null);
      }
      setIsCategoriesLoading(true);
      setCategoriesError(null);
      setIsAccountsLoading(true);
      setAccountsError(null);
    } else {
      setShowAddCategory(false);
      setCategoryToDelete(null);
      setIsDeletingCategory(false);
    }
  }

  if (
    open &&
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
            "[EditTransaction] Failed to fetch categories:",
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
            "[EditTransaction] Failed to fetch accounts:",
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

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleCategorySelect = (category: Category) => {
    setSelectedCategory(category);
  };

  const handleTypeChange = (type: TransactionType) => {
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
        scope: activeScope,
        groupId: activeGroupId,
        isGroupAdmin,
      }),
    [activeGroupId, activeScope, currentUserId, isGroupAdmin]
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
        scope: activeScope,
        groupId: activeGroupId,
        userId: currentUserId,
        selectedCategory,
      }),
    [
      activeGroupId,
      activeScope,
      categories,
      currentUserId,
      selectedCategory,
      transactionType,
    ]
  );

  const noUser = !isUserLoading && !userId;
  const effectiveAccountsError =
    accountsError ?? (noUser ? "Pengguna tidak ditemukan" : null);
  const effectiveAccountsLoading = noUser ? false : isAccountsLoading;
  const isInitialDataLoading = effectiveAccountsLoading || isCategoriesLoading;
  const isFormBlocked =
    isInitialDataLoading ||
    isSubmitting ||
    !!effectiveAccountsError ||
    !!categoriesError ||
    !transaction;
  const isAccountFieldDisabled =
    effectiveAccountsLoading ||
    !!effectiveAccountsError ||
    isSubmitting ||
    !scopedAccounts.length;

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

  const handleSubmit = async () => {
    if (isFormBlocked || !transaction) return;
    if (!selectedCategory?.id) {
      toastError("Kategori wajib dipilih");
      return;
    }
    if (formData.scope === "group" && !groupId) {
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
      category_id: selectedCategory.id,
      title: formData.title,
      account_id: formData.account,
      type: transactionType,
      total_amount: Number(formData.amount),
      scope: formData.scope,
      description: formData.description,
    };
    if (formData.scope === "group") {
      payload.group_id = groupId;
    }
    setIsSubmitting(true);
    try {
      await put(`/transactions/${transaction.id}`, payload);
      toastSuccess("Berhasil memperbarui transaksi");
      onClose();
      onSubmit();
    } catch (error) {
      toastError(
        getFriendlyErrorMessage(error, {
          context: "transaction",
          fallback: "Gagal memperbarui transaksi. Silakan coba lagi.",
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
        scope={activeScope}
        groupId={activeGroupId}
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
            <SheetTitle>Edit transaksi</SheetTitle>
            <SheetDescription>
              Ubah detail transaksi kamu di form berikut lalu simpan
              perubahannya
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 min-h-0 overflow-y-auto px-4">
            {!transaction ? (
              <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                Transaksi tidak ditemukan.
              </div>
            ) : (
              <div className="grid flex-1 auto-rows-min gap-5 sm:gap-6">
                <div className="grid gap-3">
                  <Label>Jenis Transaksi</Label>
                  <div className="w-full">
                    <Tabs
                      value={transactionType}
                      onValueChange={(value) =>
                        handleTypeChange(value as TransactionType)
                      }
                      className="w-full"
                    >
                      <TabsList className="w-full grid grid-cols-2">
                        <TabsTrigger
                          value="expense"
                          className="w-full flex gap-4 items-center self-center"
                          disabled={isSubmitting}
                        >
                          <TrendingDown className="text-red-500" />
                          Pengeluaran
                        </TabsTrigger>
                        <TabsTrigger
                          value="income"
                          className="w-full flex gap-4 items-center self-center"
                          disabled={isSubmitting}
                        >
                          <TrendingUp className="text-green-500" />
                          Pemasukan
                        </TabsTrigger>
                      </TabsList>
                      <TabsContent value="expense" className="my-2 space-y-3">
                        <ExpenseForm
                          isAccountsLoading={effectiveAccountsLoading}
                          accountsError={effectiveAccountsError}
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
                      <TabsContent value="income" className="my-2 space-y-3">
                        <IncomeForm
                          accounts={scopedAccounts}
                          isAccountsLoading={effectiveAccountsLoading}
                          accountsError={effectiveAccountsError}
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
            )}
          </div>
          <SheetFooter className="flex gap-2 flex-col">
            <Button
              onClick={handleSubmit}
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

const EditTransaction = (props: EditTransactionProps) => {
  if (props.transaction?.is_transfer) {
    return (
      <TransferForm
        isOpen={props.open}
        editTransactionId={props.transaction.id}
        onClose={props.onClose}
        onSuccess={props.onSubmit}
      />
    );
  }
  return <EditRegularTransaction {...props} />;
};

export default EditTransaction;
