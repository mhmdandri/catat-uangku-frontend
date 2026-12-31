"use client";

import { memo, useEffect, useState } from "react";
import {
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  FileText,
  Loader2,
  Wallet,
  XCircle,
} from "lucide-react";
import { get, post } from "@/lib/axios";
import { useUser } from "@/components/providers/UserProvider";
import { useBuddyStore } from "@/store/useBuddyStore";
import { useAssistantStore } from "@/store/useAssistantStore";
import { useDataSyncStore } from "@/store/useDataSyncStore";
import { toastError, toastSuccess } from "@/lib/toast";
import type { ApprovalCardStatus, TransferDraftAction } from "@/lib/types/assistant";
import type { Account, AccountListResponse } from "@/lib/types/account";

type Props = {
  messageId: string;
  draft: TransferDraftAction;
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

function TransferApprovalCardComponent({
  messageId,
  draft,
  status,
  cardIndex = 0,
  compact = false,
}: Props) {
  const { user } = useUser();
  const updateCardStatus = useAssistantStore((s) => s.updateCardStatus);
  const triggerReaction = useBuddyStore((s) => s.triggerReaction);

  const [title, setTitle] = useState(draft.title || "Transfer Antar Rekening");
  const [amount, setAmount] = useState(String(draft.amount));
  const [description, setDescription] = useState(draft.description ?? "");
  const [date, setDate] = useState(draft.date);
  const [fromAccountId, setFromAccountId] = useState(draft.from_account_id ?? "");
  const [toAccountId, setToAccountId] = useState(draft.to_account_id ?? "");

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const isLocked = status !== "pending";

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
    ? "inline-flex items-center gap-1 rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-45"
    : "inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-45";

  useEffect(() => {
    let cancelled = false;
    async function loadAccounts() {
      if (!user?.data?.id) return;
      setLoadingAccounts(true);
      try {
        const res = await get<AccountListResponse>(`/accounts/user/${user.data.id}`);
        if (cancelled) return;
        setAccounts((res.data ?? []).filter((a) => a.is_active !== false));
      } catch (err) {
        console.error("[TransferApprovalCard] Gagal memuat rekening:", err);
      } finally {
        if (!cancelled) setLoadingAccounts(false);
      }
    }
    void loadAccounts();
    return () => {
      cancelled = true;
    };
  }, [user?.data?.id]);

  const parsedAmount = Number(amount);
  const sameAccount =
    fromAccountId.trim().length > 0 && fromAccountId === toAccountId;
  const canSubmit =
    !isLocked &&
    !submitting &&
    title.trim().length > 0 &&
    Number.isFinite(parsedAmount) &&
    parsedAmount > 0 &&
    fromAccountId.trim().length > 0 &&
    toAccountId.trim().length > 0 &&
    !sameAccount &&
    date.trim().length > 0;

  async function handleApprove() {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const cleanTitle = title.trim();
      const taggedTitle = /\[via\s+nata\]\s*$/i.test(cleanTitle)
        ? cleanTitle
        : `${cleanTitle} [via Nata]`;

      const todayStr = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Jakarta",
      });
      const transferDatePayload =
        date && date !== todayStr
          ? { date: new Date(`${date}T12:00:00+07:00`).toISOString() }
          : {};

      await post("/transactions/transfer", {
        from_account_id: fromAccountId,
        to_account_id: toAccountId,
        title: taggedTitle,
        total_amount: parsedAmount,
        ...(description.trim() ? { description: description.trim() } : {}),
        ...transferDatePayload,
      });

      updateCardStatus(messageId, "saved", cardIndex);
      useDataSyncStore.getState().bumpDataVersion();
      toastSuccess("Transfer berhasil dicatat");

      const shortAmount = formatShortRp(parsedAmount);
      triggerReaction({
        type: "transfer",
        tag: "TRANSFER TERCATAT",
        message: `Saldo Rp${shortAmount} sudah dipindahkan bareng Nata.`,
        burstType: "transfer",
        burstLabel: `Rp${shortAmount}`,
        durationMs: 3200,
      });
    } catch (err) {
      console.error("[TransferApprovalCard] Gagal transfer:", err);
      toastError("Gagal mencatat transfer. Coba lagi ya.");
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
        <span className={`${badgeClass} gap-1 bg-sky-500/15 text-sky-400`}>
          <ArrowRightLeft className="h-3 w-3" />
          Draf Transfer
        </span>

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
              <Wallet className="h-3 w-3" />
              Rekening Asal {!fromAccountId && status === "pending" && <span className="text-amber-500">*wajib</span>}
            </span>
            <select
              value={fromAccountId}
              disabled={isLocked || loadingAccounts}
              onChange={(e) => setFromAccountId(e.target.value)}
              className={`${selectClass} ${
                !fromAccountId && status === "pending" ? "border-amber-500/70" : "border-border"
              }`}
            >
              <option value="">
                {loadingAccounts ? "Memuat rekening..." : "Pilih rekening asal"}
              </option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.currency}){acc.scope === "group" ? " · Grup" : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className={iconLabelClass}>
              <Wallet className="h-3 w-3" />
              Rekening Tujuan {!toAccountId && status === "pending" && <span className="text-amber-500">*wajib</span>}
            </span>
            <select
              value={toAccountId}
              disabled={isLocked || loadingAccounts}
              onChange={(e) => setToAccountId(e.target.value)}
              className={`${selectClass} ${
                (!toAccountId || sameAccount) && status === "pending"
                  ? "border-amber-500/70"
                  : "border-border"
              }`}
            >
              <option value="">
                {loadingAccounts ? "Memuat rekening..." : "Pilih rekening tujuan"}
              </option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.currency}){acc.scope === "group" ? " · Grup" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>

        {sameAccount && status === "pending" && (
          <p className="text-[11px] text-amber-400">
            Rekening asal dan tujuan tidak boleh sama.
          </p>
        )}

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
            Setujui & Transfer
          </button>
        </div>
      )}
    </div>
  );
}

export const TransferApprovalCard = memo(TransferApprovalCardComponent);
