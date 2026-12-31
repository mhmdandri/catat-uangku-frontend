"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, XCircle, Wallet, Tag, Calendar, FileText } from "lucide-react";
import { get, post } from "@/lib/axios";
import { useUser } from "@/components/providers/UserProvider";
import { useBuddyStore } from "@/store/useBuddyStore";
import { useAssistantStore } from "@/store/useAssistantStore";
import { useDataSyncStore } from "@/store/useDataSyncStore";
import { toastError, toastSuccess } from "@/lib/toast";
import type { ApprovalCardStatus, TransactionDraftAction } from "@/lib/types/assistant";
import type { Category } from "@/lib/types/category";
import type { Account, AccountListResponse } from "@/lib/types/account";

type Props = {
  messageId: string;
  draft: TransactionDraftAction;
  status: ApprovalCardStatus;
  cardIndex?: number;
  compact?: boolean;
};

function formatRupiahInput(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatShortRp(amount: number) {
  const value = Math.round(Number(amount || 0));
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}jt`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}rb`;
  return `${value}`;
}

function TransactionApprovalCardComponent({
  messageId,
  draft,
  status,
  cardIndex = 0,
  compact = false,
}: Props) {
  const { user } = useUser();
  const updateCardStatus = useAssistantStore((s) => s.updateCardStatus);
  const triggerReaction = useBuddyStore((s) => s.triggerReaction);

  const [title, setTitle] = useState(draft.title);
  const [amount, setAmount] = useState(String(draft.amount));
  const [description, setDescription] = useState(draft.description ?? "");
  const [date, setDate] = useState(draft.date);
  const [categoryId, setCategoryId] = useState(draft.category_id ?? "");
  const [accountId, setAccountId] = useState(draft.account_id ?? "");

  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const isLocked = status !== "pending";
  const isIncome = draft.tx_type === "income";

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === accountId) ?? null,
    [accounts, accountId]
  );
  const effectiveGroupId =
    selectedAccount?.scope === "group" && selectedAccount.group_id
      ? selectedAccount.group_id
      : !selectedAccount && draft.scope === "group" && draft.group_id
        ? draft.group_id
        : null;
  const isGroup = Boolean(effectiveGroupId);

  const rootClass = compact
    ? "mt-0 rounded-xl border border-border bg-card p-2.5 shadow-sm"
    : "mt-2.5 rounded-2xl border border-border bg-card p-3.5 shadow-sm";
  const headerClass = compact
    ? "mb-2 flex items-center justify-between gap-2"
    : "mb-3 flex items-center justify-between gap-2";
  const badgeClass = compact
    ? "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold"
    : "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold";
  const fieldsClass = compact ? "space-y-1.5 text-xs" : "space-y-2.5 text-xs";
  const gridClass = compact
    ? "grid grid-cols-2 gap-1.5"
    : "grid grid-cols-1 gap-2 sm:grid-cols-2";
  const labelClass = compact
    ? "text-[10px] font-medium text-muted-foreground"
    : "text-[11px] font-medium text-muted-foreground";
  const iconLabelClass = compact
    ? "flex items-center gap-1 text-[10px] font-medium text-muted-foreground"
    : "flex items-center gap-1 text-[11px] font-medium text-muted-foreground";
  const inputClass = compact
    ? "w-full min-w-0 rounded-md border border-border bg-background px-2 py-1 text-[11px] text-foreground outline-none focus:border-emerald-500 disabled:opacity-60"
    : "w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-emerald-500 disabled:opacity-60";
  const selectClass = compact
    ? "w-full min-w-0 rounded-md border bg-background px-2 py-1 text-[11px] text-foreground outline-none focus:border-emerald-500 disabled:opacity-60"
    : "w-full rounded-lg border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-emerald-500 disabled:opacity-60";
  const actionsClass = compact
    ? "mt-2 flex items-center justify-end gap-1.5"
    : "mt-3 flex items-center justify-end gap-2";
  const cancelClass = compact
    ? "rounded-md border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition hover:bg-muted disabled:opacity-50"
    : "rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-muted disabled:opacity-50";
  const submitClass = compact
    ? "inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45"
    : "inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45";

  const personalAccounts = useMemo(
    () => accounts.filter((a) => a.scope !== "group"),
    [accounts]
  );
  const groupAccounts = useMemo(
    () => accounts.filter((a) => a.scope === "group"),
    [accounts]
  );

  useEffect(() => {
    let cancelled = false;
    async function loadAccounts() {
      if (!user?.data?.id) return;
      setLoadingOptions(true);
      try {
        const accRes = await get<AccountListResponse>(
          `/accounts/user/${user.data.id}`
        );
        if (cancelled) return;
        setAccounts((accRes.data ?? []).filter((a) => a.is_active !== false));
      } catch (err) {
        console.error("[TransactionApprovalCard] Gagal memuat rekening:", err);
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    }
    void loadAccounts();
    return () => {
      cancelled = true;
    };
  }, [user?.data?.id]);

  useEffect(() => {
    let cancelled = false;
    async function loadCategories() {
      if (!user?.data?.id) return;
      try {
        const catUrl = effectiveGroupId
          ? `/categories?group_id=${encodeURIComponent(effectiveGroupId)}`
          : "/categories";
        const catRes = await get<{ data: Category[] }>(catUrl);
        if (cancelled) return;
        setCategories(catRes.data ?? []);
      } catch (err) {
        console.error("[TransactionApprovalCard] Gagal memuat kategori:", err);
      }
    }
    void loadCategories();
    return () => {
      cancelled = true;
    };
  }, [user?.data?.id, effectiveGroupId]);

  const filteredCategories = useMemo(
    () =>
      categories
        .filter((c) => c.type === draft.tx_type)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [categories, draft.tx_type]
  );

  const parsedAmount = Number(amount);
  const canSubmit =
    !isLocked &&
    !submitting &&
    title.trim().length > 0 &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0 &&
    categoryId.trim().length > 0 &&
    accountId.trim().length > 0 &&
    date.trim().length > 0;

  async function handleApprove() {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const cleanTitle = title.trim();
      const taggedTitle = /\[via\s+nata\]\s*$/i.test(cleanTitle)
        ? cleanTitle
        : `${cleanTitle} [via Nata]`;

      await post("/transactions", {
        category_id: categoryId,
        account_id: accountId,
        type: draft.tx_type,
        title: taggedTitle,
        total_amount: parsedAmount,
        date,
        scope: isGroup ? "group" : "personal",
        ...(isGroup && effectiveGroupId ? { group_id: effectiveGroupId } : {}),
        description: description.trim(),
      });

      updateCardStatus(messageId, "saved", cardIndex);
      useDataSyncStore.getState().bumpDataVersion();
      toastSuccess("Transaksi berhasil dicatat");

      const shortAmount = formatShortRp(parsedAmount);
      triggerReaction({
        type: isIncome ? "income" : "expense",
        tag: isIncome ? "PEMASUKAN MASUK" : "PENGELUARAN TERCATAT",
        message: isIncome
          ? `Yeay! Pemasukan +Rp${shortAmount} sudah dicatat bareng Nata.`
          : `Pengeluaran -Rp${shortAmount} sudah dicatat. Tetap semangat atur arus kas ya!`,
        burstType: isIncome ? "income" : "expense",
        burstLabel: `${isIncome ? "+" : "-"}Rp${shortAmount}`,
        durationMs: 3200,
      });
    } catch (err) {
      console.error("[TransactionApprovalCard] Gagal menyimpan transaksi:", err);
      toastError("Gagal menyimpan transaksi. Coba lagi ya.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleCancel() {
    if (isLocked || submitting) return;
    updateCardStatus(messageId, "cancelled", cardIndex);
  }

  return (
    <div className={rootClass}>
      <div className={headerClass}>
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`${badgeClass} ${
              isIncome
                ? "bg-emerald-500/15 text-emerald-500"
                : "bg-rose-500/15 text-rose-500"
            }`}
          >
            {isIncome ? "Draf Pemasukan" : "Draf Pengeluaran"}
          </span>
          {isGroup && (
            <span className={`${badgeClass} bg-indigo-500/15 text-indigo-400`}>
              Grup{effectiveGroupId === draft.group_id && draft.group_name ? ` · ${draft.group_name}` : ""}
            </span>
          )}
        </div>

        {status === "saved" && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-500">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Tercatat
          </span>
        )}
        {status === "cancelled" && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <XCircle className="h-3.5 w-3.5" />
            Dibatalkan
          </span>
        )}
      </div>

      <div className={fieldsClass}>
        <div className={gridClass}>
          <label className="space-y-1">
            <span className={labelClass}>Judul</span>
            <input
              type="text"
              value={title}
              disabled={isLocked}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="space-y-1">
            <span className={labelClass}>Nominal (Rp)</span>
            <input
              type="text"
              inputMode="numeric"
              value={formatRupiahInput(amount)}
              disabled={isLocked}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
              placeholder="0"
              className={`${inputClass} tabular-nums`}
            />
          </label>
        </div>

        <div className={gridClass}>
          <label className="space-y-1">
            <span className={iconLabelClass}>
              <Tag className="h-3 w-3" />
              Kategori
            </span>
            <select
              value={categoryId}
              disabled={isLocked || loadingOptions}
              onChange={(e) => setCategoryId(e.target.value)}
              className={inputClass}
            >
              <option value="">
                {loadingOptions ? "Memuat kategori..." : "Pilih kategori"}
              </option>
              {filteredCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className={iconLabelClass}>
              <Wallet className="h-3 w-3" />
              Rekening {!accountId && status === "pending" && <span className="text-amber-500">*wajib</span>}
            </span>
            <select
              value={accountId}
              disabled={isLocked || loadingOptions}
              onChange={(e) => setAccountId(e.target.value)}
              className={`${selectClass} ${
                !accountId && status === "pending"
                  ? "border-amber-500/70"
                  : "border-border"
              }`}
            >
              <option value="">
                {loadingOptions ? "Memuat rekening..." : "Pilih rekening"}
              </option>
              {personalAccounts.length > 0 && (
                <optgroup label="Rekening Pribadi">
                  {personalAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.currency})
                    </option>
                  ))}
                </optgroup>
              )}
              {groupAccounts.length > 0 && (
                <optgroup label="Rekening Grup">
                  {groupAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.currency}) · Grup
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </label>
        </div>

        <div className={gridClass}>
          <label className="space-y-1">
            <span className={iconLabelClass}>
              <Calendar className="h-3 w-3" />
              Tanggal
            </span>
            <input
              type="date"
              value={date}
              disabled={isLocked}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </label>

          <label className="space-y-1">
            <span className={iconLabelClass}>
              <FileText className="h-3 w-3" />
              Deskripsi
            </span>
            <input
              type="text"
              value={description}
              disabled={isLocked}
              placeholder="Catatan tambahan (opsional)"
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
            />
          </label>
        </div>
      </div>

      {status === "pending" && (
        <div className={actionsClass}>
          <button
            type="button"
            onClick={handleCancel}
            disabled={submitting}
            className={cancelClass}
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleApprove}
            disabled={!canSubmit}
            className={submitClass}
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Setujui & Simpan
          </button>
        </div>
      )}
    </div>
  );
}

export const TransactionApprovalCard = memo(TransactionApprovalCardComponent);
