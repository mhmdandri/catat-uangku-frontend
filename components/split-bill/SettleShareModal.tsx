"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, X } from "lucide-react";
import { get, put } from "@/lib/axios";
import { useUser } from "@/components/providers/UserProvider";
import { useDataSyncStore } from "@/store/useDataSyncStore";
import { toastError, toastSuccess } from "@/lib/toast";
import type { Account, AccountListResponse } from "@/lib/types/account";
import type { Category } from "@/lib/types/category";
import type { SplitBill, SplitBillShare } from "@/lib/types/splitBill";

type Props = {
  bill: SplitBill;
  share: SplitBillShare;
  onClose: () => void;
  onSettled: (updated: SplitBill) => void;
};

export function SettleShareModal({ bill, share, onClose, onSettled }: Props) {
  const { user } = useUser();
  const userId = user?.data?.id;
  const [recordIncome, setRecordIncome] = useState(false);
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    async function load() {
      try {
        const [accRes, catRes] = await Promise.all([
          get<AccountListResponse>(`/accounts/user/${userId}`),
          get<{ data: Category[] }>("/categories"),
        ]);
        if (cancelled) return;
        setAccounts(
          (accRes.data ?? []).filter(
            (a) => a.is_active !== false && a.scope !== "group"
          )
        );
        const incomeCats = (catRes.data ?? [])
          .filter((c) => c.type === "income")
          .sort((a, b) => a.name.localeCompare(b.name));
        setCategories(incomeCats);
        const splitBillCat = incomeCats.find(
          (c) => c.name.toLowerCase() === "split bill"
        );
        if (splitBillCat) {
          setCategoryId(splitBillCat.id);
        } else if (incomeCats.length > 0) {
          setCategoryId(incomeCats[0].id);
        }
      } catch {
        // ignore
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function handleConfirm() {
    if (recordIncome && (!accountId || !categoryId)) {
      toastError("Pilih rekening dan kategori untuk mencatat pelunasan");
      return;
    }
    setSubmitting(true);
    try {
      const res = await put<{ data: SplitBill }>(
        `/split-bills/shares/${share.id}/settle`,
        {
          record_income: recordIncome,
          ...(recordIncome ? { account_id: accountId, category_id: categoryId } : {}),
        }
      );
      if (recordIncome) {
        useDataSyncStore.getState().bumpDataVersion();
      }
      toastSuccess(`${share.display_name} ditandai lunas`);
      onSettled(res.data);
      onClose();
    } catch (err) {
      const maybeAxios = err as { response?: { data?: { error?: string } } };
      toastError(maybeAxios?.response?.data?.error || "Gagal menandai lunas");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[1px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Tandai Lunas</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
          Konfirmasi pelunasan dari{" "}
          <strong className="text-foreground">{share.display_name}</strong> sebesar{" "}
          <strong className="text-emerald-400">
            Rp {Math.round(share.amount_owed).toLocaleString("id-ID")}
          </strong>{" "}
          untuk <strong className="text-foreground">{bill.title}</strong>.
        </p>

        <div className="space-y-2.5 rounded-xl border border-border bg-background/60 p-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
            <input
              type="checkbox"
              checked={recordIncome}
              onChange={(e) => setRecordIncome(e.target.checked)}
              className="h-4 w-4 rounded accent-emerald-600"
            />
            Catat sebagai pemasukan pelunasan di rekening saya
          </label>
          {recordIncome && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-emerald-500"
              >
                <option value="">Pilih rekening</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.currency})
                  </option>
                ))}
              </select>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-emerald-500"
              >
                <option value="">Pilih kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            Konfirmasi Lunas
          </button>
        </div>
      </div>
    </div>
  );
}
