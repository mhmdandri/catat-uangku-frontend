"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  Camera,
  ImagePlus,
  Loader2,
  RotateCcw,
  ScanText,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { extractReceiptText, type OcrProgress } from "@/lib/receiptOcr";
import { toastError } from "@/lib/toast";
import { NataBuddyAvatar } from "@/components/buddy/NataBuddyAvatar";
import { TransactionApprovalCard } from "@/components/assistant/TransactionApprovalCard";
import { TransferApprovalCard } from "@/components/assistant/TransferApprovalCard";
import { SuggestionChips } from "@/components/assistant/SuggestionChips";
import { useUser } from "@/components/providers/UserProvider";
import { useBuddyStore } from "@/store/useBuddyStore";
import {
  FALLBACK_STARTER_PROMPTS,
  useAssistantStore,
} from "@/store/useAssistantStore";

import type { BuddyAIEmotion } from "@/lib/types/assistant";
import type { BuddyIdleMicroId, BuddyMoodId, BuddyReactionId } from "@/lib/types/buddy";

function mapEmotionToAvatar(
  emotion: BuddyAIEmotion | undefined,
  fallbackMood: BuddyMoodId
): { mood: BuddyMoodId; reaction: BuddyReactionId; idleMicro: BuddyIdleMicroId } {
  switch (emotion) {
    case "happy":
      return { mood: "happy", reaction: null, idleMicro: "sparkle-eyes" };
    case "empathetic":
      return { mood: "worried", reaction: null, idleMicro: "tilt" };
    case "cautious":
      return { mood: "alert", reaction: null, idleMicro: null };
    case "confused":
      return { mood: fallbackMood, reaction: "confused", idleMicro: null };
    case "balanced":
      return { mood: "balanced", reaction: null, idleMicro: null };
    default:
      return { mood: fallbackMood, reaction: null, idleMicro: null };
  }
}

const EMOTION_STATUS_LABEL: Record<BuddyAIEmotion, string> = {
  happy: "Ikut senang!",
  balanced: "Asisten keuanganmu",
  empathetic: "Turut prihatin, semangat ya",
  cautious: "Yuk sedikit rem pelan-pelan",
  confused: "Belum yakin maksudmu",
};

type Props = {
  compact?: boolean;
  headerActions?: ReactNode;
};

export function NataAssistantChat({ compact = false, headerActions }: Props) {
  const { user } = useUser();
  const buddyConfig = useBuddyStore((s) => s.config);
  const buddyMood = useBuddyStore((s) => s.mood);

  const messages = useAssistantStore((s) => s.messages);
  const isLoading = useAssistantStore((s) => s.isLoading);
  const aiState = useAssistantStore((s) => s.aiState);
  const sendMessage = useAssistantStore((s) => s.sendMessage);
  const finishStreaming = useAssistantStore((s) => s.finishStreaming);
  const clearMessages = useAssistantStore((s) => s.clearMessages);
  const starterPrompts = useAssistantStore((s) => s.starterPrompts);
  const loadStarterPrompts = useAssistantStore((s) => s.loadStarterPrompts);

  const [input, setInput] = useState("");
  const [pendingReceipt, setPendingReceipt] = useState<{
    file: File;
    previewUrl: string;
  } | null>(null);
  const [isScanningOcr, setIsScanningOcr] = useState(false);
  const [ocrProgress, setOcrProgress] = useState<OcrProgress | null>(null);
  const [scanMenuOpen, setScanMenuOpen] = useState(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setIsOnline(navigator.onLine);
    });
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (!scanMenuOpen && !lightboxImageUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setScanMenuOpen(false);
        setLightboxImageUrl(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scanMenuOpen, lightboxImageUrl]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input]);

  const userFirstName = (user?.data?.name || "").trim().split(/\s+/)[0];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    if (messages.length > 1) return;
    queueMicrotask(() => {
      void loadStarterPrompts();
    });
  }, [loadStarterPrompts, messages.length]);

  const latestMessage = messages[messages.length - 1];
  const latestAssistantEmotion =
    latestMessage?.role === "assistant" && !latestMessage.isError
      ? latestMessage.emotion
      : undefined;
  const headerVisual = mapEmotionToAvatar(latestAssistantEmotion, buddyMood);
  const headerReaction =
    !aiState && latestMessage?.role === "assistant"
      ? latestMessage.isError
        ? "confused"
        : latestMessage.action && latestMessage.cardStatus === "pending"
          ? "income"
          : headerVisual.reaction
      : null;

  const statusLabel =
    isScanningOcr || aiState === "searching"
      ? `${buddyConfig.name} lagi baca struk...`
      : aiState === "thinking"
        ? `${buddyConfig.name} lagi berpikir...`
        : aiState === "typing"
          ? `${buddyConfig.name} lagi mengetik...`
          : latestAssistantEmotion
            ? EMOTION_STATUS_LABEL[latestAssistantEmotion]
            : compact
              ? "Asisten keuanganmu"
              : "Siap bantu baca & catat keuangan";

  function clearPendingReceipt(revoke = true) {
    setPendingReceipt((prev) => {
      if (prev && revoke) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  }

  function selectReceiptFile(file: File | null | undefined) {
    if (!file || isScanningOcr || isLoading) return;
    if (!file.type.startsWith("image/")) {
      toastError("File harus berupa gambar (JPG, PNG, atau WebP).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toastError("Ukuran gambar maksimal 8 MB.");
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    setPendingReceipt((prev) => {
      if (prev) URL.revokeObjectURL(prev.previewUrl);
      return { file, previewUrl };
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    inputRef.current?.focus();
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    selectReceiptFile(file);
  }

  function handlePaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const items = Array.from(e.clipboardData?.items ?? []);
    const imgItem = items.find((item) => item.type.startsWith("image/"));
    if (imgItem) {
      const file = imgItem.getAsFile();
      if (file) {
        e.preventDefault();
        selectReceiptFile(file);
      }
    }
  }

  function fillComposer(prompt: string) {
    if (isLoading || isScanningOcr) return;
    // Quick prompts only prefill the composer; user must press Send/Enter.
    setInput(prompt);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      const end = prompt.length;
      el.setSelectionRange(end, end);
    });
  }

  async function dispatchComposer() {
    if (isLoading || isScanningOcr) return;
    const note = input.trim();

    if (pendingReceipt) {
      const receipt = pendingReceipt;
      setInput("");
      // Keep previewUrl alive so it stays visible in the chat bubble (local only)
      clearPendingReceipt(false);
      setIsScanningOcr(true);
      setOcrProgress({ status: "Membaca struk...", progress: 8 });
      try {
        const extracted = await extractReceiptText(receipt.file, (info) =>
          setOcrProgress(info)
        );
        const hiddenPayload = `[HASIL OCR STRUK]\n${extracted}${
          note ? `\n\nCatatan tambahan ${note}` : ""
        }`;
        setIsScanningOcr(false);
        setOcrProgress(null);
        await sendMessage(hiddenPayload, {
          localImageUrl: receipt.previewUrl,
          displayContent: note || "Tolong catat struk ini ya",
        });
      } catch (err) {
        setIsScanningOcr(false);
        setOcrProgress(null);
        URL.revokeObjectURL(receipt.previewUrl);
        toastError(
          err instanceof Error ? err.message : "Gagal membaca teks dari struk."
        );
      }
      return;
    }

    if (!note) return;
    setInput("");
    await sendMessage(note);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await dispatchComposer();
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 border-emerald-500/70 bg-background">
            <NataBuddyAvatar
              config={buddyConfig}
              mood={aiState || isScanningOcr ? buddyMood : headerVisual.mood}
              aiState={isScanningOcr ? "searching" : aiState}
              reaction={headerReaction}
              idleMicro={!aiState && !isScanningOcr ? headerVisual.idleMicro : null}
              tight
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-semibold text-foreground">
                {buddyConfig.name} AI
              </p>
              <Sparkles className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            </div>
            <p className="truncate text-xs text-muted-foreground">{statusLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={clearMessages}
            title="Mulai percakapan baru"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          {headerActions}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg, msgIndex) => {
          const isUser = msg.role === "user";
          const isLatestMessage = msgIndex === messages.length - 1;
          const msgActions =
            msg.actions && msg.actions.length > 0
              ? msg.actions
              : msg.action
                ? [msg.action]
                : [];
          const showCards = !isUser && !msg.isStreaming && msgActions.length > 0;
          const quickLinkCandidates =
            !isUser && !msg.isStreaming
              ? [
                  ...(msg.quickLink ? [msg.quickLink] : []),
                  ...(msg.quickLinks ?? []),
                ]
              : [];
          const visibleQuickLinks = quickLinkCandidates.filter(
            (link, idx, arr) =>
              arr.findIndex((other) => other.href === link.href) === idx
          );
          const showFollowUp =
            !isUser &&
            isLatestMessage &&
            !msg.isStreaming &&
            !msg.isError &&
            !isLoading &&
            !pendingReceipt &&
            !isScanningOcr &&
            Boolean(msg.suggestedPrompts?.length);

          return (
            <div
              key={msg.id}
              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[90%] ${compact ? "sm:max-w-[92%]" : "sm:max-w-[78%]"}`}
              >
                <div
                  onClick={() => {
                    if (msg.isStreaming) finishStreaming(msg.id);
                  }}
                  className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? "bg-emerald-600 text-white rounded-br-sm"
                      : msg.isError
                        ? "border border-rose-500/30 bg-rose-500/10 text-rose-200 rounded-bl-sm"
                        : "border border-border bg-card text-foreground rounded-bl-sm"
                  } ${msg.isStreaming ? "cursor-pointer" : ""}`}
                >
                  {msg.localImageUrl && (
                    <button
                      type="button"
                      onClick={() => setLightboxImageUrl(msg.localImageUrl!)}
                      title="Klik untuk memperbesar struk"
                      className="mb-1.5 block overflow-hidden rounded-lg border border-white/15 transition hover:opacity-90"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={msg.localImageUrl}
                        alt="Struk lokal"
                        className="h-28 w-24 object-cover"
                      />
                    </button>
                  )}
                  {msg.id.startsWith("nata-welcome") && userFirstName
                    ? `Halo, ${userFirstName}! Nata siap bantu cek arus kas, cari catatan lama, atau buatkan draf transaksi baru. Mau mulai dari mana?`
                    : msg.displayContent ??
                      (msg.content.startsWith("[HASIL OCR STRUK]")
                        ? "Mengirim foto struk untuk dicatat"
                        : msg.content)}
                  {msg.isStreaming && (
                    <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-emerald-500 align-middle" />
                  )}
                </div>

                {visibleQuickLinks.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {visibleQuickLinks.map((link) => (
                      <Link
                        key={`${link.href}-${link.label}`}
                        href={link.href}
                        onClick={() => {
                          if (compact) useAssistantStore.getState().setWidgetOpen(false);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20"
                      >
                        {link.label}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    ))}
                  </div>
                )}

                {showCards &&
                  msgActions.map((act, idx) => {
                    const cardStatus =
                      msg.cardStatuses?.[idx] ?? msg.cardStatus ?? "pending";
                    return act.type === "create_transfer" ? (
                      <TransferApprovalCard
                        key={`${msg.id}-card-${idx}`}
                        messageId={msg.id}
                        cardIndex={idx}
                        draft={act}
                        status={cardStatus}
                      />
                    ) : (
                      <TransactionApprovalCard
                        key={`${msg.id}-card-${idx}`}
                        messageId={msg.id}
                        cardIndex={idx}
                        draft={act}
                        status={cardStatus}
                      />
                    );
                  })}

                {showFollowUp && (
                  <SuggestionChips
                    prompts={msg.suggestedPrompts ?? []}
                    onSelect={fillComposer}
                    ariaLabel={`Saran lanjutan dari ${buddyConfig.name}`}
                    className="mt-2"
                  />
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start">
            <div className="rounded-2xl rounded-bl-sm border border-border bg-card px-3.5 py-2.5 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <span>{buddyConfig.name} lagi berpikir</span>
                <span className="inline-flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:0ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:240ms]" />
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Starter suggestion chips */}
      {messages.length <= 1 &&
        !pendingReceipt &&
        !isScanningOcr &&
        !isLoading && (
          <SuggestionChips
            prompts={starterPrompts ?? FALLBACK_STARTER_PROMPTS}
            onSelect={fillComposer}
            ariaLabel={`Saran pertanyaan untuk ${buddyConfig.name}`}
            className="px-4 pb-2"
          />
        )}

      {/* Subtle Reading Progress */}
      {isScanningOcr && ocrProgress && (
        <div className="mx-3 mb-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
          <div className="mb-1 flex items-center justify-between gap-2 text-emerald-400">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {buddyConfig.name} lagi membaca struk...
            </span>
            <span className="tabular-nums font-semibold">{ocrProgress.progress}%</span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-background/80">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-200"
              style={{ width: `${ocrProgress.progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Local Image Attachment Preview (OCR text stays hidden) */}
      {pendingReceipt && !isScanningOcr && (
        <div className="mx-3 mb-2 flex items-center gap-3 rounded-xl border border-border bg-card p-2 shadow-sm">
          <button
            type="button"
            onClick={() => setLightboxImageUrl(pendingReceipt.previewUrl)}
            title="Klik untuk memeriksa foto struk"
            className="shrink-0 overflow-hidden rounded-lg border border-border transition hover:opacity-85"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pendingReceipt.previewUrl}
              alt="Preview struk"
              className="h-12 w-12 object-cover"
            />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-foreground">
              {pendingReceipt.file.name || "Foto struk"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Siap dikirim ke {buddyConfig.name} (diproses lokal di perangkatmu)
            </p>
          </div>
          <button
            type="button"
            onClick={() => clearPendingReceipt(true)}
            aria-label="Hapus gambar"
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 border-t border-border bg-card p-3 shrink-0"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="relative shrink-0">
          {scanMenuOpen && (
            <>
              <div
                onClick={() => setScanMenuOpen(false)}
                className="fixed inset-0 z-10"
              />
              <div className="absolute bottom-12 left-0 z-20 w-44 overflow-hidden rounded-xl border border-border bg-card p-1 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setScanMenuOpen(false);
                    cameraInputRef.current?.click();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-foreground transition hover:bg-muted"
                >
                  <Camera className="h-3.5 w-3.5 text-emerald-400" />
                  Ambil Foto (Kamera)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScanMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-foreground transition hover:bg-muted"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-sky-400" />
                  Pilih File / Galeri
                </button>
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => setScanMenuOpen((prev) => !prev)}
            disabled={isLoading || isScanningOcr || !isOnline}
            title={
              !isOnline
                ? "Offline — sambungkan internet dulu untuk scan & kirim"
                : "Scan struk (Kamera atau File)"
            }
            aria-label="Scan struk"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground transition hover:border-emerald-500/60 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isScanningOcr ? (
              <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
            ) : (
              <ScanText className="h-4 w-4" />
            )}
          </button>
        </div>
        <textarea
          ref={inputRef}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onPaste={handlePaste}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void dispatchComposer();
            }
          }}
          placeholder={
            pendingReceipt
              ? "Catatan opsional..."
              : `Tanya atau catat transaksi...`
          }
          disabled={isLoading || isScanningOcr}
          className="flex-1 max-h-32 resize-none overflow-y-auto rounded-xl border border-border bg-background px-3.5 py-2 text-sm leading-5 text-foreground placeholder:text-muted-foreground outline-none focus:border-emerald-500 disabled:opacity-60 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        />
        <button
          type="submit"
          disabled={(!input.trim() && !pendingReceipt) || isLoading || isScanningOcr}
          aria-label="Kirim pesan"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      {/* Receipt Image Lightbox */}
      {lightboxImageUrl && (
        <div
          onClick={() => setLightboxImageUrl(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Preview foto struk"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <button
            type="button"
            onClick={() => setLightboxImageUrl(null)}
            aria-label="Tutup preview"
            className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white transition hover:bg-black/80"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxImageUrl}
            alt="Preview foto struk penuh"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85dvh] max-w-[92vw] rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
