"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Camera, ImagePlus, Loader2, Plus, ScanText, Trash2, Users, X } from "lucide-react";
import { get, post } from "@/lib/axios";
import { extractReceiptText, type OcrProgress } from "@/lib/receiptOcr";
import { useUser } from "@/components/providers/UserProvider";
import { useDataSyncStore } from "@/store/useDataSyncStore";
import { toastError, toastSuccess } from "@/lib/toast";
import type { Account, AccountListResponse } from "@/lib/types/account";
import type { Category } from "@/lib/types/category";
import type { SplitBill, SplitType } from "@/lib/types/splitBill";

type ParticipantDraft = {
  key: string;
  name: string;
  user_email: string;
  is_payer: boolean;
};

type ItemDraft = {
  id: string;
  name: string;
  unitPrice: string;
  quantity: string;
  participantKeys: string[];
};

function formatRupiahInput(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatRp(amount: number) {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (bill: SplitBill) => void;
};

export function SplitBillModal({ isOpen, onClose, onCreated }: Props) {
  const { user } = useUser();
  const userId = user?.data?.id;
  const payerName = (user?.data?.name || "Saya").trim();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [totalAmount, setTotalAmount] = useState("");
  const [taxAmount, setTaxAmount] = useState("");
  const [serviceAmount, setServiceAmount] = useState("");
  const [discountAmount, setDiscountAmount] = useState("");
  const [date, setDate] = useState(() =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })
  );

  const [participants, setParticipants] = useState<ParticipantDraft[]>(() =>
    isOpen
      ? [{ key: "payer", name: payerName, user_email: "", is_payer: true }]
      : []
  );
  const [newParticipantName, setNewParticipantName] = useState("");

  const [items, setItems] = useState<ItemDraft[]>([]);

  const [recordExpense, setRecordExpense] = useState(false);
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [isScanningOcr, setIsScanningOcr] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<OcrProgress | null>(null);
  const [ocrExpectedTotal, setOcrExpectedTotal] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [prevPayerName, setPrevPayerName] = useState(payerName);
  if (isOpen !== prevIsOpen || (isOpen && payerName !== prevPayerName)) {
    setPrevIsOpen(isOpen);
    setPrevPayerName(payerName);
    if (isOpen) {
      setParticipants([
        { key: "payer", name: payerName, user_email: "", is_payer: true },
      ]);
      setItems([]);
      setTitle("");
      setDescription("");
      setSplitType("equal");
      setTotalAmount("");
      setTaxAmount("");
      setServiceAmount("");
      setDiscountAmount("");
      setNewParticipantName("");
      setRecordExpense(false);
      setAccountId("");
      setCategoryId("");
      setOcrExpectedTotal(null);
      setDate(
        new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })
      );
    }
  }

  useEffect(() => {
    if (!isOpen || !userId) return;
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
        setCategories(
          (catRes.data ?? [])
            .filter((c) => c.type === "expense")
            .sort((a, b) => a.name.localeCompare(b.name))
        );
      } catch {
        // non-blocking
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [isOpen, userId]);

  const itemsSubtotal = useMemo(
    () =>
      items.reduce((sum, it) => {
        const p = Number(it.unitPrice || 0);
        const q = Math.max(1, Number(it.quantity || 1));
        return sum + (Number.isFinite(p) ? p * q : 0);
      }, 0),
    [items]
  );

  const computedTotal = useMemo(() => {
    if (splitType === "equal") return Number(totalAmount || 0);
    return (
      itemsSubtotal +
      Number(taxAmount || 0) +
      Number(serviceAmount || 0) -
      Number(discountAmount || 0)
    );
  }, [splitType, totalAmount, itemsSubtotal, taxAmount, serviceAmount, discountAmount]);

  if (!isOpen) return null;

  function addParticipant() {
    const name = newParticipantName.trim();
    if (!name) return;
    const key = `guest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setParticipants((prev) => [
      ...prev,
      { key, name, user_email: "", is_payer: false },
    ]);
    setNewParticipantName("");
  }

  function removeParticipant(key: string) {
    setParticipants((prev) => prev.filter((p) => p.key !== key));
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        participantKeys: it.participantKeys.filter((k) => k !== key),
      }))
    );
  }

  function addItem() {
    const allKeys = participants.map((p) => p.key);
    setItems((prev) => [
      ...prev,
      {
        id: `it-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: "",
        unitPrice: "",
        quantity: "1",
        participantKeys: allKeys.length > 0 ? [allKeys[0]] : [],
      },
    ]);
  }

  function toggleItemParticipant(itemId: string, participantKey: string) {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const exists = it.participantKeys.includes(participantKey);
        const next = exists
          ? it.participantKeys.filter((k) => k !== participantKey)
          : [...it.participantKeys, participantKey];
        return { ...it, participantKeys: next };
      })
    );
  }

  async function handleScanReceipt(file: File | null | undefined) {
    if (!file || isScanningOcr || submitting) return;
    setIsScanningOcr(true);
    setOcrProgress({ status: "Membaca struk di perangkatmu...", progress: 5 });
    try {
      const ocrText = await extractReceiptText(file, (info) => setOcrProgress(info));
      console.debug("[SplitBill OCR raw]", ocrText);
      setOcrProgress({ status: "Merapikan item dengan Nata AI...", progress: 95 });

      const res = await post<{
        data: {
          title?: string;
          tax_amount?: number;
          service_amount?: number;
          discount_amount?: number;
          total_amount?: number;
          items?: Array<{ name: string; unit_price: number; quantity: number }>;
        };
      }>("/split-bills/parse-receipt", { ocr_text: ocrText });

      const parsed = res?.data;
      if (!parsed || !parsed.items || parsed.items.length === 0) {
        if (parsed?.total_amount && parsed.total_amount > 0) {
          setSplitType("equal");
          setTotalAmount(String(Math.round(parsed.total_amount)));
          if (parsed.title) setTitle(parsed.title);
          toastSuccess("Total struk terbaca! Item kurang jelas, diset ke Bagi Rata.");
        } else {
          toastError("Struk kurang jelas terbaca. Silakan coba foto ulang atau isi manual.");
        }
        return;
      }

      const defaultKeys = participants.map((p) => p.key);
      if (parsed.title && !title.trim()) setTitle(parsed.title);
      setSplitType("itemized");
      setTaxAmount(parsed.tax_amount ? String(Math.round(parsed.tax_amount)) : "");
      setServiceAmount(parsed.service_amount ? String(Math.round(parsed.service_amount)) : "");
      setDiscountAmount(parsed.discount_amount ? String(Math.round(parsed.discount_amount)) : "");
      setOcrExpectedTotal(
        parsed.total_amount && parsed.total_amount > 0
          ? Math.round(parsed.total_amount)
          : null
      );
      setItems(
        parsed.items.map((it, idx) => ({
          id: `ocr-${Date.now()}-${idx}`,
          name: it.name,
          unitPrice: String(Math.round(it.unit_price)),
          quantity: String(Math.max(1, it.quantity || 1)),
          participantKeys: defaultKeys.length > 0 ? [defaultKeys[0]] : [],
        }))
      );
      toastSuccess(`${parsed.items.length} item berhasil dibaca! Tinggal pilih peserta per item.`);
    } catch (err) {
      const maybeAxios = err as { response?: { data?: { error?: string } } };
      toastError(
        maybeAxios?.response?.data?.error ||
          (err instanceof Error ? err.message : "Gagal memindai struk.")
      );
    } finally {
      setIsScanningOcr(false);
      setOcrProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (cameraInputRef.current) cameraInputRef.current.value = "";
    }
  }

  function onFilePick(e: ChangeEvent<HTMLInputElement>) {
    void handleScanReceipt(e.target.files?.[0]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toastError("Judul split bill wajib diisi");
      return;
    }
    if (participants.length < 2) {
      toastError("Tambahkan minimal 1 teman agar total minimal 2 peserta");
      return;
    }
    if (computedTotal <= 0) {
      toastError("Total tagihan harus lebih besar dari 0");
      return;
    }
    if (splitType === "itemized") {
      if (items.length === 0) {
        toastError("Tambahkan minimal 1 item");
        return;
      }
      for (const it of items) {
        if (!it.name.trim() || Number(it.unitPrice || 0) <= 0) {
          toastError("Nama dan harga setiap item wajib diisi");
          return;
        }
        if (it.participantKeys.length === 0) {
          toastError(`Pilih minimal 1 peserta untuk item "${it.name}"`);
          return;
        }
      }
    }
    if (recordExpense && (!accountId || !categoryId)) {
      toastError("Pilih rekening dan kategori untuk mencatat pengeluaran");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        split_type: splitType,
        total_amount: splitType === "equal" ? Number(totalAmount) : 0,
        tax_amount: splitType === "itemized" ? Number(taxAmount || 0) : 0,
        service_amount: splitType === "itemized" ? Number(serviceAmount || 0) : 0,
        discount_amount: splitType === "itemized" ? Number(discountAmount || 0) : 0,
        date,
        participants,
        items:
          splitType === "itemized"
            ? items.map((it) => ({
                name: it.name.trim(),
                unit_price: Number(it.unitPrice),
                quantity: Math.max(1, Number(it.quantity || 1)),
                participant_keys: it.participantKeys,
              }))
            : [],
        record_expense: recordExpense,
        ...(recordExpense ? { account_id: accountId, category_id: categoryId } : {}),
      };

      const res = await post<{ data: SplitBill }>("/split-bills", payload);
      if (recordExpense) {
        useDataSyncStore.getState().bumpDataVersion();
      }
      toastSuccess("Split bill berhasil dibuat");
      onCreated(res.data);
      onClose();
    } catch (err) {
      const maybeAxios = err as { response?: { data?: { error?: string } } };
      toastError(maybeAxios?.response?.data?.error || "Gagal membuat split bill");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      onClick={onClose}
      data-guide-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-border bg-card shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-foreground">
            Buat Split Bill Baru
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
          {/* Primary OCR Struk Shortcut */}
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={onFilePick}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={onFilePick}
              className="hidden"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-emerald-300">
                <ScanText className="h-4 w-4 shrink-0" />
                <span>
                  <strong className="font-semibold">Scan Struk (OCR + AI)</strong> — otomatis isi item, pajak &amp; diskon
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isScanningOcr || submitting}
                  onClick={() => cameraInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Kamera
                </button>
                <button
                  type="button"
                  disabled={isScanningOcr || submitting}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-background/60 px-2.5 py-1.5 text-[11px] font-medium text-emerald-300 hover:bg-background disabled:opacity-50"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  File
                </button>
              </div>
            </div>
            {isScanningOcr && ocrProgress && (
              <div className="mt-2.5">
                <div className="mb-1 flex items-center justify-between text-[11px] text-emerald-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    {ocrProgress.status}
                  </span>
                  <span className="tabular-nums font-semibold">{ocrProgress.progress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-background/80">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-200"
                    style={{ width: `${ocrProgress.progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Title & Date */}
          <div
            data-guide-target="split-bill-fields"
            className="grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-muted-foreground">Judul Tagihan</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Mis. Makan malam bareng"
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Tanggal</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-emerald-500"
              />
            </label>
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-background p-1">
            {(["equal", "itemized"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setSplitType(mode)}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  splitType === mode
                    ? "bg-emerald-600 text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {mode === "equal" ? "Bagi Rata" : "Per Item"}
              </button>
            ))}
          </div>

          {/* Participants */}
          <div className="space-y-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Users className="h-3.5 w-3.5" />
              Peserta Patungan ({participants.length})
            </span>
            <div className="flex flex-wrap gap-1.5">
              {participants.map((p) => (
                <span
                  key={p.key}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                    p.is_payer
                      ? "bg-emerald-500/15 text-emerald-400"
                      : "border border-border bg-background text-foreground"
                  }`}
                >
                  {p.name}
                  {p.is_payer && <span className="text-[10px] opacity-80">(Kamu)</span>}
                  {!p.is_payer && (
                    <button
                      type="button"
                      onClick={() => removeParticipant(p.key)}
                      className="text-muted-foreground hover:text-rose-400"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newParticipantName}
                onChange={(e) => setNewParticipantName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addParticipant();
                  }
                }}
                placeholder="Tambah nama teman (contoh: Cica, Andri)"
                className="flex-1 rounded-lg border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-emerald-500"
              />
              <button
                type="button"
                onClick={addParticipant}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah
              </button>
            </div>
          </div>

          {/* Equal Total */}
          {splitType === "equal" && (
            <div className="space-y-2 rounded-xl border border-border bg-background/60 p-3">
              <label className="space-y-1 block">
                <span className="text-xs font-medium text-muted-foreground">Total Tagihan (Rp)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={formatRupiahInput(totalAmount)}
                  onChange={(e) => setTotalAmount(e.target.value.replace(/\D/g, ""))}
                  placeholder="0"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm tabular-nums text-foreground outline-none focus:border-emerald-500"
                />
              </label>
              {participants.length >= 2 && Number(totalAmount) > 0 && (
                <p className="text-xs text-emerald-400">
                  Masing-masing sekitar{" "}
                  <strong>{formatRp(Math.floor(Number(totalAmount) / participants.length))}</strong>
                </p>
              )}
            </div>
          )}

          {/* Itemized Editor */}
          {splitType === "itemized" && (
            <div className="space-y-3 rounded-xl border border-border bg-background/60 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Daftar Item</span>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 px-2.5 py-1 text-xs font-medium text-emerald-400 hover:bg-emerald-600/30"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Item
                </button>
              </div>

              {items.length === 0 && (
                <p className="py-2 text-center text-xs text-muted-foreground">
                  Belum ada item. Klik &ldquo;Tambah Item&rdquo; untuk mulai.
                </p>
              )}

              {items.map((it) => (
                <div key={it.id} className="space-y-2 rounded-lg border border-border bg-card p-2.5">
                  <div className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={it.name}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) => (x.id === it.id ? { ...x, name: e.target.value } : x))
                        )
                      }
                      placeholder="Nama item (mis. Kopi A)"
                      className="col-span-6 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-emerald-500"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatRupiahInput(it.unitPrice)}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) =>
                            x.id === it.id
                              ? { ...x, unitPrice: e.target.value.replace(/\D/g, "") }
                              : x
                          )
                        )
                      }
                      placeholder="Harga"
                      className="col-span-3 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs tabular-nums text-foreground outline-none focus:border-emerald-500"
                    />
                    <input
                      type="number"
                      min={1}
                      value={it.quantity}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((x) => (x.id === it.id ? { ...x, quantity: e.target.value } : x))
                        )
                      }
                      className="col-span-2 rounded-lg border border-border bg-background px-2 py-1.5 text-xs tabular-nums text-foreground outline-none focus:border-emerald-500"
                    />
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))}
                      className="col-span-1 flex items-center justify-center rounded-lg text-muted-foreground hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground">Untuk:</span>
                    {participants.map((p) => {
                      const active = it.participantKeys.includes(p.key);
                      return (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => toggleItemParticipant(it.id, p.key)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                            active
                              ? "bg-emerald-600 text-white"
                              : "border border-border bg-background text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Tax / Service / Discount */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <label className="space-y-1">
                  <span className="text-[11px] text-muted-foreground">Pajak (Rp)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatRupiahInput(taxAmount)}
                    onChange={(e) => setTaxAmount(e.target.value.replace(/\D/g, ""))}
                    placeholder="0"
                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs tabular-nums outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-muted-foreground">Service (Rp)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatRupiahInput(serviceAmount)}
                    onChange={(e) => setServiceAmount(e.target.value.replace(/\D/g, ""))}
                    placeholder="0"
                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs tabular-nums outline-none focus:border-emerald-500"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-muted-foreground">Diskon (Rp)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatRupiahInput(discountAmount)}
                    onChange={(e) => setDiscountAmount(e.target.value.replace(/\D/g, ""))}
                    placeholder="0"
                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-xs tabular-nums outline-none focus:border-emerald-500"
                  />
                </label>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2 text-xs">
                <span className="text-muted-foreground">Total Akhir</span>
                <span className="font-semibold text-emerald-400 tabular-nums">
                  {formatRp(computedTotal)}
                </span>
              </div>
              {ocrExpectedTotal !== null &&
                Math.abs(computedTotal - ocrExpectedTotal) > 500 && (
                  <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-300">
                    Total item berbeda dari total struk ({formatRp(ocrExpectedTotal)}). Cek ulang harga atau item yang mungkin terlewat ya.
                  </p>
                )}
            </div>
          )}

          {/* Optional Expense Recording */}
          <div className="space-y-2.5 rounded-xl border border-border bg-background/60 p-3">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={recordExpense}
                onChange={(e) => setRecordExpense(e.target.checked)}
                className="h-4 w-4 rounded accent-emerald-600"
              />
              Catat juga sebagai pengeluaran di rekening saya
            </label>
            {recordExpense && (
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

          <label className="space-y-1 block">
            <span className="text-xs font-medium text-muted-foreground">Catatan (opsional)</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Transfer ke Mandiri ya"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-emerald-500"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-border px-4 py-2 text-xs font-medium text-muted-foreground hover:bg-muted"
            >
              Batal
            </button>
            <button
              type="submit"
              data-guide-target="split-bill-save"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Split Bill
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
