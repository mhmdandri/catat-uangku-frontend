"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Plus,
  ReceiptText,
  Trash2,
} from "lucide-react";
import { del, get, post } from "@/lib/axios";
import { useUser } from "@/components/providers/UserProvider";
import { toastError, toastSuccess } from "@/lib/toast";
import type {
  SplitBill,
  SplitBillShare,
  SplitBillSummary,
} from "@/lib/types/splitBill";
import { SplitBillModal } from "./SplitBillModal";
import { SettleShareModal } from "./SettleShareModal";

function formatRp(amount: number) {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

function getItemsForParticipant(bill: SplitBill, displayName: string) {
  if (bill.split_type !== "itemized" || !bill.items?.length) return [];
  const target = displayName.trim().toLowerCase();
  return bill.items
    .filter((it) =>
      (it.assigned_names ?? []).some((n) => n.trim().toLowerCase() === target)
    )
    .map((it) => {
      const shareCount = Math.max(1, it.assigned_names?.length ?? 1);
      const qtyLabel = it.quantity > 1 ? `${it.quantity}× ` : "";
      const sharedLabel = shareCount > 1 ? ` (÷${shareCount})` : "";
      return `${qtyLabel}${it.name}${sharedLabel}`;
    });
}

function buildShareMessage(bill: SplitBill, share: SplitBillShare, linkUrl: string) {
  const personItems = getItemsForParticipant(bill, share.display_name);
  const lines = [
    `Hai ${share.display_name}, ini tagihan Split Bill *${bill.title}*`,
    `Bagianmu: ${formatRp(share.amount_owed)} (dibayar ${bill.paid_by_name})`,
  ];
  if (personItems.length > 0) {
    lines.push(...personItems.map((item) => `• ${item}`));
  }
  lines.push(
    "",
    "Konfirmasi pembayaranmu lewat link ini (berlaku 1x isi):",
    linkUrl
  );
  return lines.join("\n");
}

export function SplitBillsPage() {
  const { user, isLoading: isUserLoading } = useUser();
  const userId = user?.data?.id;
  const [bills, setBills] = useState<SplitBill[]>([]);
  const [summary, setSummary] = useState<SplitBillSummary | null>(null);
  const [filter, setFilter] = useState<"all" | "open" | "settled">("all");
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [expandedBillIds, setExpandedBillIds] = useState<Record<string, boolean>>({});
  const [settleTarget, setSettleTarget] = useState<{
    bill: SplitBill;
    share: SplitBillShare;
  } | null>(null);

  function toggleExpand(billId: string) {
    setExpandedBillIds((prev) => ({ ...prev, [billId]: !prev[billId] }));
  }

  const fetchAll = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const qs = filter === "all" ? "" : `?status=${filter}`;
      const [listRes, sumRes] = await Promise.all([
        get<{ data: SplitBill[] }>(`/split-bills${qs}`),
        get<{ data: SplitBillSummary }>("/split-bills/summary"),
      ]);
      setBills(listRes.data ?? []);
      setSummary(sumRes.data ?? null);
    } catch {
      toastError("Gagal memuat daftar split bill");
    } finally {
      setLoading(false);
    }
  }, [userId, filter]);

  if (!isUserLoading && !userId && loading) {
    setLoading(false);
  }

  useEffect(() => {
    if (isUserLoading || !userId) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void fetchAll();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fetchAll, isUserLoading, userId]);

  async function handleCopyShareMessage(bill: SplitBill, share: SplitBillShare) {
    try {
      const res = await post<{ data: { token: string } }>(
        `/split-bills/shares/${share.id}/link`,
        {}
      );
      const token = res?.data?.token;
      if (!token) throw new Error("Token tidak tersedia");
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const linkUrl = `${origin}/split-bill/pay/${token}`;
      await navigator.clipboard.writeText(buildShareMessage(bill, share, linkUrl));
      toastSuccess(`Pesan & link konfirmasi untuk ${share.display_name} disalin!`);
      void fetchAll();
    } catch {
      toastError("Gagal membuat atau menyalin link pesan");
    }
  }

  async function handleDelete(bill: SplitBill) {
    if (!confirm(`Hapus split bill "${bill.title}"?`)) return;
    try {
      await del(`/split-bills/${bill.id}`);
      toastSuccess("Split bill dihapus");
      void fetchAll();
    } catch {
      toastError("Gagal menghapus split bill");
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5 rounded-xl border border-border bg-card p-1">
          {(["all", "open", "settled"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                filter === tab
                  ? "bg-emerald-600 text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab === "all" ? "Semua" : tab === "open" ? "Belum Lunas" : "Lunas"}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" />
          Buat Split Bill
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Belum Terkumpul</p>
          <p className="mt-1 text-2xl font-bold text-amber-400 tabular-nums">
            {formatRp(summary?.total_outstanding ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {summary?.open_count ?? 0} tagihan aktif
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Sudah Lunas</p>
          <p className="mt-1 text-2xl font-bold text-emerald-400 tabular-nums">
            {formatRp(summary?.total_collected ?? 0)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {summary?.settled_count ?? 0} tagihan selesai
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-xs text-muted-foreground">Belum Bayar Teratas</p>
          {summary?.outstanding_by_debtor && summary.outstanding_by_debtor.length > 0 ? (
            <div className="mt-1.5 space-y-1 text-xs">
              {summary.outstanding_by_debtor.slice(0, 3).map((d) => (
                <div key={d.name} className="flex items-center justify-between gap-2">
                  <span className="truncate text-foreground">{d.name}</span>
                  <span className="font-semibold text-amber-400 tabular-nums">
                    {formatRp(d.amount)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">Semua sudah beres!</p>
          )}
        </div>
      </div>

      {/* Bill List */}
      {loading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Memuat daftar split bill...
        </div>
      ) : bills.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card p-10 text-center">
          <ReceiptText className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm font-medium text-foreground">Belum ada split bill</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Klik &ldquo;Buat Split Bill&rdquo; untuk bagi tagihan rata atau per item bareng teman.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {bills.map((bill) => (
            <div
              key={bill.id}
              className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="truncate text-base font-semibold text-foreground">
                      {bill.title}
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        bill.status === "settled"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-amber-500/15 text-amber-400"
                      }`}
                    >
                      {bill.status === "settled" ? "Lunas" : "Belum Lunas"}
                    </span>
                    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                      {bill.split_type === "equal" ? "Bagi Rata" : "Per Item"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {bill.date} • Dibayar {bill.paid_by_name}
                  </p>
                </div>
                <p className="shrink-0 text-base font-bold text-foreground tabular-nums">
                  {formatRp(bill.total_amount)}
                </p>
              </div>

              {bill.description && (
                <p className="mt-2 text-xs text-muted-foreground">{bill.description}</p>
              )}

              {/* Shares */}
              <div className="mt-3 space-y-1.5 border-t border-border pt-3">
                {bill.shares.map((sh) => {
                  const personItems = getItemsForParticipant(bill, sh.display_name);
                  return (
                    <div
                      key={sh.id}
                      className="flex items-start justify-between gap-2 rounded-lg bg-background/60 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate font-medium text-foreground">
                            {sh.display_name}
                          </span>
                          {sh.is_payer && (
                            <span className="text-[10px] text-muted-foreground">(Pembayar)</span>
                          )}
                        </div>
                        {personItems.length > 0 && (
                          <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                            {personItems.join(" • ")}
                          </p>
                        )}
                        {!sh.is_paid &&
                          sh.verification_status &&
                          sh.verification_status !== "none" && (
                            <p
                              className={`mt-1 text-[10px] font-medium ${
                                sh.verification_status === "ocr_matched"
                                  ? "text-emerald-400"
                                  : sh.verification_status === "ocr_mismatch"
                                    ? "text-rose-400"
                                    : "text-amber-400"
                              }`}
                            >
                              {sh.verification_status === "ocr_matched"
                                ? "Bukti transfer perlu dikonfirmasi — "
                                : sh.verification_status === "ocr_mismatch"
                                  ? "⚠ Nominal Tidak Sesuai — "
                                  : sh.payment_method === "cash"
                                    ? "Cash — "
                                    : ""}
                              {sh.verification_note || "Menunggu verifikasi"}
                            </p>
                          )}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                        <span className="font-semibold tabular-nums text-foreground">
                          {formatRp(sh.amount_owed)}
                        </span>
                        {sh.is_paid ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" />
                            Lunas
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleCopyShareMessage(bill, sh)}
                              title={`Salin pesan tagihan untuk ${sh.display_name}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-[10px] font-medium text-foreground transition hover:bg-muted"
                            >
                              <Copy className="h-3 w-3" />
                              {sh.verification_status === "ocr_mismatch"
                                ? "Kirim Ulang Link"
                                : "Salin Pesan"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSettleTarget({ bill, share: sh })}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-500"
                            >
                              Tandai Lunas
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Expandable Full Itemized Breakdown */}
              {bill.split_type === "itemized" &&
                bill.items &&
                bill.items.length > 0 &&
                expandedBillIds[bill.id] && (
                  <div className="mt-3 space-y-1.5 rounded-lg border border-border bg-background/40 p-3 text-xs">
                    <p className="text-[11px] font-semibold text-muted-foreground">
                      Rincian Item Struk
                    </p>
                    {bill.items.map((it) => (
                      <div
                        key={it.id}
                        className="flex items-start justify-between gap-2 border-b border-border/50 pb-1.5 last:border-b-0 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {it.quantity}× {it.name}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {formatRp(it.unit_price)}/item • Untuk{" "}
                            {(it.assigned_names ?? []).join(", ")}
                          </p>
                        </div>
                        <span className="shrink-0 font-semibold tabular-nums text-foreground">
                          {formatRp(it.line_total)}
                        </span>
                      </div>
                    ))}
                    {(bill.tax_amount > 0 ||
                      bill.service_amount > 0 ||
                      bill.discount_amount > 0) && (
                      <div className="space-y-0.5 border-t border-border pt-1.5 text-[11px] text-muted-foreground">
                        {bill.tax_amount > 0 && (
                          <div className="flex justify-between">
                            <span>Pajak (proporsional)</span>
                            <span className="tabular-nums">{formatRp(bill.tax_amount)}</span>
                          </div>
                        )}
                        {bill.service_amount > 0 && (
                          <div className="flex justify-between">
                            <span>Service (proporsional)</span>
                            <span className="tabular-nums">{formatRp(bill.service_amount)}</span>
                          </div>
                        )}
                        {bill.discount_amount > 0 && (
                          <div className="flex justify-between text-emerald-400">
                            <span>Diskon (proporsional)</span>
                            <span className="tabular-nums">-{formatRp(bill.discount_amount)}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

              {/* Actions */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                <div>
                  {bill.split_type === "itemized" &&
                    bill.items &&
                    bill.items.length > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleExpand(bill.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/10"
                      >
                        {expandedBillIds[bill.id] ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" />
                            Sembunyikan Item
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" />
                            Lihat {bill.items.length} Item
                          </>
                        )}
                      </button>
                    )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDelete(bill)}
                    aria-label="Hapus split bill"
                    className="inline-flex items-center justify-center rounded-lg border border-border p-1.5 text-muted-foreground transition hover:border-rose-500/40 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <SplitBillModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={() => void fetchAll()}
      />

      {settleTarget && (
        <SettleShareModal
          bill={settleTarget.bill}
          share={settleTarget.share}
          onClose={() => setSettleTarget(null)}
          onSettled={() => void fetchAll()}
        />
      )}
    </div>
  );
}
