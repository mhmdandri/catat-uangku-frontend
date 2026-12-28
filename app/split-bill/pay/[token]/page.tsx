"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  Banknote,
  Camera,
  CheckCircle2,
  Clock,
  ImagePlus,
  Loader2,
  ReceiptText,
  Send,
} from "lucide-react";
import { extractReceiptText, type OcrProgress } from "@/lib/receiptOcr";
import type { PublicSharePayment } from "@/lib/types/splitBill";

function formatRp(amount: number) {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

export default function PublicSplitBillPayPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token ?? "";

  const [data, setData] = useState<PublicSharePayment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [method, setMethod] = useState<"transfer" | "cash">("transfer");
  const [note, setNote] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [ocrProgress, setOcrProgress] = useState<OcrProgress | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/public/split-bills/pay/${encodeURIComponent(token)}`, {
          cache: "no-store",
        });
        const json = (await res.json()) as { data?: PublicSharePayment; error?: string };
        if (!res.ok || !json.data) {
          if (!cancelled) setError(json.error || "Link pembayaran tidak ditemukan.");
          return;
        }
        if (!cancelled) setData(json.data);
      } catch {
        if (!cancelled) setError("Gagal memuat detail tagihan.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  function handleSelectFile(file: File | null | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setSubmitError("File harus berupa gambar (JPG, PNG, atau WebP).");
      return;
    }
    setSubmitError(null);
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProofFile(file);
    setProofPreview(URL.createObjectURL(file));
  }

  async function handleConfirm() {
    if (!data || submitting) return;
    setSubmitError(null);
    setSubmitting(true);

    try {
      let ocrText = "";
      if (method === "transfer") {
        if (!proofFile) {
          setSubmitError("Upload atau foto bukti transfer terlebih dahulu.");
          setSubmitting(false);
          return;
        }
        setOcrProgress({ status: "Membaca bukti transfer...", progress: 10 });
        try {
          ocrText = await extractReceiptText(proofFile, (info) => setOcrProgress(info));
        } catch {
          // If OCR fails/times out, still allow manual verification by creator
          ocrText = "";
        }
        setOcrProgress({ status: "Memverifikasi nominal...", progress: 95 });
      }

      const res = await fetch(
        `/api/public/split-bills/pay/${encodeURIComponent(token)}/confirm`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            payment_method: method,
            ocr_text: ocrText,
            note: note.trim(),
          }),
        }
      );
      const json = (await res.json()) as { data?: PublicSharePayment; error?: string };
      if (!res.ok || !json.data) {
        setSubmitError(json.error || "Gagal mengirim konfirmasi.");
        return;
      }
      setData(json.data);
    } catch {
      setSubmitError("Terjadi kendala jaringan. Coba lagi sebentar ya.");
    } finally {
      setSubmitting(false);
      setOcrProgress(null);
    }
  }

  const isClosed = Boolean(data && (data.is_paid || data.is_used || data.is_expired));

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-4 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-xl">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <ReceiptText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-foreground">Konfirmasi Split Bill</h1>
            <p className="text-xs text-muted-foreground">Natakas</p>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
            Memuat tagihan...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-center text-sm text-rose-300">
            <AlertCircle className="mx-auto mb-2 h-6 w-6" />
            {error}
          </div>
        )}

        {!loading && data && (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-background/60 p-4">
              <p className="text-xs text-muted-foreground">{data.bill_title}</p>
              <p className="mt-1 text-2xl font-bold text-emerald-400 tabular-nums">
                {formatRp(data.amount_owed)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Untuk <strong className="text-foreground">{data.participant_name}</strong> •
                Dibayar oleh <strong className="text-foreground">{data.paid_by_name}</strong> ({data.bill_date})
              </p>

              {data.items.length > 0 && (
                <div className="mt-3 space-y-1 border-t border-border pt-2.5 text-xs text-muted-foreground">
                  <p className="font-medium text-foreground">Rincian item kamu</p>
                  {data.items.map((item, idx) => (
                    <p key={idx}>• {item}</p>
                  ))}
                </div>
              )}
              {data.bill_description && (
                <p className="mt-2 border-t border-border pt-2 text-xs text-muted-foreground">
                  {data.bill_description}
                </p>
              )}
            </div>

            {isClosed ? (
              <div className="rounded-xl border border-border bg-background/60 p-4 text-center">
                {data.is_paid ? (
                  <>
                    <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-emerald-400" />
                    <p className="text-sm font-semibold text-foreground">Tagihan Sudah Lunas</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Terima kasih! Pembayaranmu sudah dikonfirmasi lunas.
                    </p>
                  </>
                ) : data.is_used ? (
                  <>
                    <Clock className="mx-auto mb-2 h-7 w-7 text-amber-400" />
                    <p className="text-sm font-semibold text-foreground">
                      {data.verification_status === "ocr_matched"
                        ? "Bukti Transfer Perlu Dikonfirmasi"
                        : data.verification_status === "ocr_mismatch"
                          ? "Nominal Perlu Dicek Manual"
                          : "Menunggu Verifikasi Pembuat"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {data.verification_note ||
                        "Konfirmasi pembayaranmu sudah diterima. Link ini sudah tidak bisa diisi ulang."}
                    </p>
                  </>
                ) : (
                  <>
                    <AlertCircle className="mx-auto mb-2 h-7 w-7 text-rose-400" />
                    <p className="text-sm font-semibold text-foreground">Link Sudah Kedaluwarsa</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Minta {data.paid_by_name} untuk mengirimkan link baru ya.
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-background p-1">
                  <button
                    type="button"
                    onClick={() => setMethod("transfer")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      method === "transfer"
                        ? "bg-emerald-600 text-white"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Send className="h-3.5 w-3.5" />
                    Transfer
                  </button>
                  <button
                    type="button"
                    onClick={() => setMethod("cash")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                      method === "cash"
                        ? "bg-emerald-600 text-white"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Banknote className="h-3.5 w-3.5" />
                    Cash (Tunai)
                  </button>
                </div>

                {method === "transfer" ? (
                  <div className="space-y-2.5 rounded-xl border border-border bg-background/60 p-3">
                    <p className="text-xs text-muted-foreground">
                      Upload bukti transfer untuk dicek nominalnya secara otomatis (diproses lokal di perangkatmu).
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleSelectFile(e.target.files?.[0])}
                      className="hidden"
                    />
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => handleSelectFile(e.target.files?.[0])}
                      className="hidden"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => cameraInputRef.current?.click()}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600/20 py-2 text-xs font-semibold text-emerald-400 hover:bg-emerald-600/30"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        Kamera
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border py-2 text-xs font-medium text-foreground hover:bg-muted"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        Pilih File
                      </button>
                    </div>
                    {proofPreview && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={proofPreview}
                        alt="Bukti transfer"
                        className="mx-auto max-h-40 rounded-lg border border-border object-contain"
                      />
                    )}
                    {ocrProgress && (
                      <div className="space-y-1 text-[11px] text-emerald-400">
                        <div className="flex justify-between">
                          <span>{ocrProgress.status}</span>
                          <span>{ocrProgress.progress}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
                          <div
                            className="h-full bg-emerald-500 transition-all"
                            style={{ width: `${ocrProgress.progress}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-border bg-background/60 p-3 text-xs text-muted-foreground">
                    Untuk pembayaran tunai (cash), <strong className="text-foreground">{data.paid_by_name}</strong> akan memverifikasi secara manual sebelum status berubah menjadi Lunas.
                  </div>
                )}

                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Catatan opsional (mis. sudah transfer via BCA)"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-emerald-500"
                />

                {submitError && (
                  <p className="text-xs text-rose-400">{submitError}</p>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleConfirm()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Konfirmasi Sudah Bayar
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
