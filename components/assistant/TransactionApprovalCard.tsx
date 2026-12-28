"use client";

import { useEffect, useMemo, useState } from "react";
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

export function TransactionApprovalCard({
  messageId,
  draft,
  status,
  cardIndex = 0,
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
    <div className="mt-2.5 rounded-2xl border border-border bg-card p-3.5 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              isIncome
                ? "bg-emerald-500/15 text-emerald-500"
                : "bg-rose-500/15 text-rose-500"
            }`}
          >
            {isIncome ? "Draf Pemasukan" : "Draf Pengeluaran"}
          </span>
          {isGroup && (
            <span className="inline-flex items-center rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-400">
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

      <div className="space-y-2.5 text-xs">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground">Judul</span>
            <input
              type="text"
              value={title}
              disabled={isLocked}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-emerald-500 disabled:opacity-60"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground">Nominal (Rp)</span>
            <input
              type="text"
              inputMode="numeric"
              value={formatRupiahInput(amount)}
              disabled={isLocked}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
              placeholder="0"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground tabular-nums outline-none focus:border-emerald-500 disabled:opacity-60"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Tag className="h-3 w-3" />
              Kategori
            </span>
            <select
              value={categoryId}
              disabled={isLocked || loadingOptions}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-emerald-500 disabled:opacity-60"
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
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Wallet className="h-3 w-3" />
              Rekening {!accountId && status === "pending" && <span className="text-amber-500">*wajib</span>}
            </span>
            <select
              value={accountId}
              disabled={isLocked || loadingOptions}
              onChange={(e) => setAccountId(e.target.value)}
              className={`w-full rounded-lg border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-emerald-500 disabled:opacity-60 ${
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

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Calendar className="h-3 w-3" />
              Tanggal
            </span>
            <input
              type="date"
              value={date}
              disabled={isLocked}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-emerald-500 disabled:opacity-60"
            />
          </label>

          <label className="space-y-1">
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <FileText className="h-3 w-3" />
              Deskripsi
            </span>
            <input
              type="text"
              value={description}
              disabled={isLocked}
              placeholder="Catatan tambahan (opsional)"
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-emerald-500 disabled:opacity-60"
            />
          </label>
        </div>
      </div>

      {status === "pending" && (
        <div className="mt-3 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCancel}
            disabled={submitting}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-muted disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleApprove}
            disabled={!canSubmit}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Setujui & Simpan
          </button>
        </div>
      )}
    </div>
  );
}
