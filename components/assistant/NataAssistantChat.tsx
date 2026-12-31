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
  Mic,
  RotateCcw,
  ScanText,
  Send,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { extractReceiptText, type OcrProgress } from "@/lib/receiptOcr";
import {
  createSpeechRecognitionSession,
  isSpeechToTextSecureContext,
  isSpeechToTextSupported,
  MAX_SPEECH_RECORDING_MS,
  type SpeechRecognitionSession,
} from "@/lib/speechToText";
import { toastError } from "@/lib/toast";
import {
  EMOTION_AVATAR_RING_CLASS,
  EMOTION_STATUS_LABEL,
  EMOTION_STATUS_TEXT_CLASS,
  mapAssistantEmotionToAvatar,
} from "@/lib/assistantEmotion";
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


type Props = {
  compact?: boolean;
  headerActions?: ReactNode;
};

function formatRecordingDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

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
  const [sttSupported, setSttSupported] = useState(false);
  const [sttSecureContext, setSttSecureContext] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [scanMenuOpen, setScanMenuOpen] = useState(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const speechRecognitionRef = useRef<SpeechRecognitionSession | null>(null);
  const recordingStartedAtRef = useRef(0);
  const recordingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setSttSupported(isSpeechToTextSupported());
      setSttSecureContext(isSpeechToTextSecureContext());
    });
  }, []);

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
    return () => {
      if (recordingTimerRef.current !== null) {
        window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      const session = speechRecognitionRef.current;
      speechRecognitionRef.current = null;
      session?.abort();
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
  const headerVisual = mapAssistantEmotionToAvatar(
    latestAssistantEmotion,
    buddyMood
  );
  const isPreparingReply = aiState === "thinking" || aiState === "searching";
  const isVoiceBusy = isRecording || isTranscribing;
  const maxRecordingSeconds = Math.ceil(MAX_SPEECH_RECORDING_MS / 1000);
  const headerReaction =
    !isPreparingReply && !isScanningOcr && !isVoiceBusy && latestMessage?.role === "assistant"
      ? latestMessage.isError
        ? "confused"
        : latestMessage.action && latestMessage.cardStatus === "pending"
          ? "income"
          : headerVisual.reaction
      : null;
  const avatarRingClass = latestAssistantEmotion
    ? EMOTION_AVATAR_RING_CLASS[latestAssistantEmotion]
    : "border-emerald-500/70";
  const statusTextClass = latestAssistantEmotion
    ? EMOTION_STATUS_TEXT_CLASS[latestAssistantEmotion]
    : "text-muted-foreground";

  const statusLabel =
    isScanningOcr || aiState === "searching"
      ? `${buddyConfig.name} lagi baca struk...`
      : isRecording
        ? `${buddyConfig.name} sedang mendengarkan...`
        : isTranscribing
          ? `${buddyConfig.name} lagi mengubah suara jadi teks...`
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
    if (!file || isScanningOcr || isRecording || isTranscribing || isLoading) return;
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

  function clearRecordingTimer() {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }

  function focusComposerAtEnd() {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = inputRef.current;
        if (!el) return;
        el.focus();
        const end = el.value.length;
        el.setSelectionRange(end, end);
      });
    });
  }

  function appendTranscriptToComposer(text: string) {
    const cleaned = text.replace(/\s+/g, " ").trim();
    if (!cleaned) return;
    setInput((prev) => {
      const trimmed = prev.trim();
      return trimmed ? `${trimmed} ${cleaned}` : cleaned;
    });
    focusComposerAtEnd();
  }

  function resetVoiceState() {
    clearRecordingTimer();
    speechRecognitionRef.current = null;
    setIsRecording(false);
    setRecordingSeconds(0);
    setIsTranscribing(false);
    setInterimTranscript("");
  }

  function stopVoiceRecognition() {
    const session = speechRecognitionRef.current;
    if (!session) return;
    // Hentikan timer dulu supaya stop() tidak dipanggil berulang setiap tick
    // saat menunggu event onend/teks final dari browser.
    clearRecordingTimer();
    // Tetap di state sibuk sampai event onend datang dan teks final masuk.
    setIsRecording(false);
    setIsTranscribing(true);
    session.stop();
  }

  function cancelVoiceRecognition() {
    const session = speechRecognitionRef.current;
    speechRecognitionRef.current = null;
    session?.abort();
    resetVoiceState();
  }

  function startVoiceRecognition() {
    if (isRecording || isTranscribing || isLoading || isScanningOcr) return;
    if (!isSpeechToTextSupported()) {
      toastError(
        "Browser ini belum mendukung pengenalan suara. Silakan ketik pesanmu ya."
      );
      return;
    }
    if (!sttSecureContext) {
      toastError(
        "Mikrofon hanya bisa dipakai lewat HTTPS atau localhost. Alamat HTTP seperti http://IP-LAN:3000 tidak diizinkan browser untuk mikrofon, jadi popup izin tidak muncul."
      );
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      toastError(
        "Pengenalan suara browser butuh koneksi internet. Sambungkan internet atau ketik pesanmu manual ya."
      );
      return;
    }

    clearRecordingTimer();
    setInterimTranscript("");
    setRecordingSeconds(0);

    let session: SpeechRecognitionSession | null = null;
    try {
      session = createSpeechRecognitionSession({
        onInterim: (interim) => {
          if (speechRecognitionRef.current !== session) return;
          setInterimTranscript(interim);
        },
        onFinal: (text) => {
          if (speechRecognitionRef.current !== session) return;
          appendTranscriptToComposer(text);
        },
        onError: (code, message) => {
          if (speechRecognitionRef.current !== session) return;
          console.warn("[STT] Web Speech API error:", code);
          toastError(message);
        },
        onEnd: () => {
          if (speechRecognitionRef.current !== session) return;
          resetVoiceState();
        },
      });
    } catch (err) {
      console.error("[STT] gagal memulai Web Speech API:", err);
      resetVoiceState();
      toastError(
        "Gagal memulai pengenalan suara. Coba lagi atau ketik pesanmu manual ya."
      );
      return;
    }

    if (!session) return;
    speechRecognitionRef.current = session;
    recordingStartedAtRef.current = Date.now();
    setIsRecording(true);

    recordingTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - recordingStartedAtRef.current;
      setRecordingSeconds(
        Math.min(
          Math.ceil(MAX_SPEECH_RECORDING_MS / 1000),
          Math.floor(elapsed / 1000)
        )
      );
      if (elapsed >= MAX_SPEECH_RECORDING_MS) {
        stopVoiceRecognition();
      }
    }, 250);
  }

  function toggleVoiceRecognition() {
    if (isRecording) {
      stopVoiceRecognition();
    } else {
      startVoiceRecognition();
    }
  }

  function fillComposer(prompt: string) {
    if (isLoading || isScanningOcr || isRecording || isTranscribing) return;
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
    if (isLoading || isScanningOcr || isRecording || isTranscribing) return;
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
      <div
        className={`flex items-center justify-between gap-3 border-b border-border bg-card py-3 shrink-0 ${
          compact ? "px-4" : "px-4 sm:px-6"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`h-11 w-11 shrink-0 overflow-hidden rounded-full border-2 bg-background transition-colors duration-300 ${avatarRingClass}`}
          >
            <NataBuddyAvatar
              config={buddyConfig}
              mood={isPreparingReply || isScanningOcr ? buddyMood : headerVisual.mood}
              aiState={isScanningOcr ? "searching" : aiState}
              reaction={headerReaction}
              idleMicro={!isScanningOcr && !isPreparingReply ? headerVisual.idleMicro : null}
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
            <p className={`truncate text-xs transition-colors duration-300 ${statusTextClass}`}>
              {statusLabel}
            </p>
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
      <div
        className={`flex-1 overflow-y-auto py-4 space-y-4 ${
          compact ? "px-4" : "px-4 sm:px-6"
        }`}
      >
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
            !isVoiceBusy &&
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
        !isVoiceBusy &&
        !isLoading && (
          <SuggestionChips
            prompts={starterPrompts ?? FALLBACK_STARTER_PROMPTS}
            onSelect={fillComposer}
            ariaLabel={`Saran pertanyaan untuk ${buddyConfig.name}`}
            className={compact ? "px-4 pb-2" : "px-4 pb-2 sm:px-6"}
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

      {/* Voice recording indicator */}
      {isRecording && (
        <div className="mx-3 mb-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-medium text-rose-400">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
              </span>
              Mendengarkan...{" "}
              <span className="tabular-nums">
                {formatRecordingDuration(recordingSeconds)} /{" "}
                {formatRecordingDuration(maxRecordingSeconds)}
              </span>
            </span>
            <button
              type="button"
              onClick={cancelVoiceRecognition}
              className="rounded-md px-2 py-1 text-[11px] font-medium text-rose-300 transition hover:bg-rose-500/15"
            >
              Batal
            </button>
          </div>
          {interimTranscript && (
            <p className="mt-1.5 line-clamp-2 pl-4 text-[11px] italic text-rose-200/90">
              &ldquo;{interimTranscript}&rdquo;
            </p>
          )}
          <p className="mt-1 pl-4 text-[10px] text-muted-foreground">
            Diproses oleh layanan pengenalan suara browser, bukan server
            Natakas.
          </p>
        </div>
      )}

      {/* Voice transcription finishing state */}
      {isTranscribing && (
        <div className="mx-3 mb-2 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400">
          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
          Menyelesaikan transkripsi...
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
        className={`flex items-end gap-2 border-t border-border bg-card shrink-0 ${
          compact ? "p-3" : "p-3 sm:px-6 sm:py-3.5"
        }`}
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
            disabled={isLoading || isScanningOcr || isVoiceBusy || !isOnline}
            title={
              !isOnline
                ? "Offline — sambungkan internet dulu untuk scan & kirim"
                : isVoiceBusy
                  ? "Selesaikan rekaman suara dulu ya"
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
        {sttSupported && (
          <button
            type="button"
            onClick={toggleVoiceRecognition}
            disabled={isLoading || isScanningOcr || isTranscribing || !isOnline}
            title={
              isRecording
                ? "Selesai bicara"
                : isTranscribing
                  ? "Menyelesaikan transkripsi..."
                  : !sttSecureContext
                    ? "Mikrofon butuh HTTPS atau localhost (HTTP LAN tidak diizinkan browser)"
                    : !isOnline
                      ? "Offline — pengenalan suara browser butuh internet"
                      : "Bicara ke Nata (pakai pengenalan suara browser)"
            }
            aria-label={
              isRecording ? "Selesai merekam suara" : "Rekam suara untuk Nata"
            }
            aria-pressed={isRecording}
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition disabled:cursor-not-allowed disabled:opacity-45 ${
              isRecording
                ? "border-rose-500/60 bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                : "border-border bg-background text-muted-foreground hover:border-emerald-500/60 hover:text-emerald-400"
            }`}
          >
            {isTranscribing ? (
              <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
            ) : isRecording ? (
              <Square className="h-4 w-4 fill-current" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>
        )}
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
            isRecording
              ? "Sedang mendengarkan... tekan tombol merah untuk selesai."
              : isTranscribing
                ? "Menyelesaikan transkripsi..."
                : pendingReceipt
                  ? "Catatan opsional..."
                  : `Tanya atau catat transaksi...`
          }
          disabled={isLoading || isScanningOcr || isVoiceBusy}
          className="flex-1 max-h-32 resize-none overflow-y-auto rounded-xl border border-border bg-background px-3.5 py-2 text-sm leading-5 text-foreground placeholder:text-muted-foreground outline-none focus:border-emerald-500 disabled:opacity-60 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        />
        <button
          type="submit"
          disabled={
            (!input.trim() && !pendingReceipt) ||
            isLoading ||
            isScanningOcr ||
            isVoiceBusy
          }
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
