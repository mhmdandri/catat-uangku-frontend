"use client";

import { createPortal } from "react-dom";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Camera,
  ImagePlus,
  Loader2,
  Mic,
  RotateCcw,
  ScanText,
  Send,
  Sparkles,
  Square,
  Video,
  Volume2,
  X,
} from "lucide-react";
import { extractReceiptText, type OcrProgress } from "@/lib/receiptOcr";
import { NataVideoCallOverlay } from "@/components/assistant/NataVideoCallOverlay";
import { NataReceiptCamera } from "@/components/assistant/NataReceiptCamera";
import { NataChatMessageItem } from "@/components/assistant/NataChatMessageItem";
import {
  MAX_CALL_RECORDING_MS,
  MAX_SPEECH_RECORDING_MS,
} from "@/lib/speechToText";
import { toastError } from "@/lib/toast";
import { matchGuideFlow } from "@/lib/guideFlows";
import { useGuideStore } from "@/store/useGuideStore";
import {
  EMOTION_AVATAR_RING_CLASS,
  EMOTION_STATUS_LABEL,
  EMOTION_STATUS_TEXT_CLASS,
  mapAssistantEmotionToAvatar,
} from "@/lib/assistantEmotion";
import { NataBuddyAvatar } from "@/components/buddy/NataBuddyAvatar";
import { SuggestionChips } from "@/components/assistant/SuggestionChips";
import { useUser } from "@/components/providers/UserProvider";
import { useBuddyStore } from "@/store/useBuddyStore";
import {
  FALLBACK_STARTER_PROMPTS,
  useAssistantStore,
} from "@/store/useAssistantStore";
import { useSpeechSynthesis } from "@/hooks/useSpeechSynthesis";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { useVideoCallFlow } from "@/hooks/useVideoCallFlow";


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
  const [scanMenuOpen, setScanMenuOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [callScanPreviewUrl, setCallScanPreviewUrl] = useState<string | null>(
    null
  );
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const callFileInputRef = useRef<HTMLInputElement | null>(null);
  const callOcrRequestIdRef = useRef(0);
  const callModeRef = useRef(false);
  const pendingVoiceReplyRef = useRef(false);

  const { speechStatus, speechProgress, activeSpeechText, speakText, stopSpeech } =
    useSpeechSynthesis();
  const startGuide = useGuideStore((s) => s.startGuide);
  const lastTriggeredGuideMessageId = useGuideStore(
    (s) => s.lastTriggeredMessageId
  );

  const {
    sttSupported,
    isRecording,
    isTranscribing,
    recordingSeconds,
    interimTranscript,
    startRecognition,
    stopRecognition,
    cancelRecognition,
    toggleRecognition,
  } = useSpeechRecognition({
    onFinalTranscript: (text) => deliverVoiceTranscript(text),
    beforeStart: stopSpeech,
    canStart: () => !isLoading && !isScanningOcr,
  });

  const {
    callMode,
    callPttHeld,
    callMicPermission,
    callSpeakerEnabled,
    enterVideoCall,
    endVideoCall,
    startPtt,
    endPtt,
    toggleSpeaker,
  } = useVideoCallFlow({
    sttSupported,
    isOnline,
    isLoading,
    isScanningOcr,
    isRecording,
    isTranscribing,
    stopSpeech,
    cancelRecognition,
    stopRecognition,
    startRecognition,
  });

  const handleFinishStreaming = useCallback(
    (messageId: string) => finishStreaming(messageId),
    [finishStreaming]
  );
  const handleImageClick = useCallback((url: string) => {
    setLightboxImageUrl(url);
  }, []);
  const handlePlaySpeech = useCallback(
    (text: string) => {
      void speakText(text);
    },
    [speakText]
  );
  const handleCloseWidget = useCallback(() => {
    useAssistantStore.getState().setWidgetOpen(false);
  }, []);
  const handleSelectPrompt = useCallback(
    (prompt: string) => {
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
    },
    [isLoading, isScanningOcr, isRecording, isTranscribing]
  );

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
    callModeRef.current = callMode;
  }, [callMode]);

  useEffect(() => {
    return () => {
      callOcrRequestIdRef.current += 1;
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
    if (!pendingVoiceReplyRef.current) return;
    if (isLoading) return;
    const latest = messages[messages.length - 1];
    if (!latest || latest.role !== "assistant") return;
    // Mulai TTS lebih awal: pakai fullContent begitu respons AI tiba, tanpa
    // menunggu efek typewriter selesai (di call mode typewriter juga dilewati).
    if (latest.isStreaming && !latest.fullContent) return;
    const replyText = latest.fullContent ?? latest.content;
    if (!replyText) return;
    pendingVoiceReplyRef.current = false;
    if (callMode && !callSpeakerEnabled) return;
    void speakText(replyText);
  }, [messages, isLoading, callMode, callSpeakerEnabled, speakText]);

  // Panduan UI sederhana: saat user bertanya "cara ..." ke Nata dan balasan
  // selesai, sorot elemen aplikasi yang relevan sesuai flow yang cocok.
  useEffect(() => {
    if (callMode) return;
    const latest = messages[messages.length - 1];
    if (
      !latest ||
      latest.role !== "assistant" ||
      latest.isError ||
      latest.isStreaming
    ) {
      return;
    }
    if (lastTriggeredGuideMessageId === latest.id) return;
    const reply = (latest.fullContent ?? latest.content ?? "").trim();
    if (!reply) return;
    let userText = "";
    for (let i = messages.length - 2; i >= 0; i -= 1) {
      const candidate = messages[i];
      if (candidate.role === "user") {
        userText = (candidate.displayContent ?? candidate.content ?? "").trim();
        break;
      }
    }
    if (!userText) return;
    const flowId = matchGuideFlow(userText);
    if (flowId) {
      startGuide(flowId, latest.id);
    }
  }, [callMode, messages, startGuide, lastTriggeredGuideMessageId]);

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
          : speechStatus === "loading"
            ? `${buddyConfig.name} lagi menyiapkan suara...`
            : speechStatus === "playing"
              ? `${buddyConfig.name} sedang bicara...`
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
  }

  function openReceiptCamera() {
    stopSpeech();
    cancelRecognition();
    setScannerOpen(true);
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

  function deliverVoiceTranscript(text: string) {
    const cleaned = text.replace(/\s+/g, " ").trim();
    if (!cleaned) return;
    if (callMode && !pendingReceipt && !isLoading && !isScanningOcr) {
      const typed = input.trim();
      const combined = typed ? `${typed} ${cleaned}` : cleaned;
      stopSpeech();
      setInput("");
      pendingVoiceReplyRef.current = true;
      void sendMessage(combined, {
        skipTypewriter: true,
        voiceMode: true,
      });
      return;
    }
    appendTranscriptToComposer(cleaned);
  }

  async function dispatchComposer() {
    if (isLoading || isScanningOcr || isRecording || isTranscribing) return;
    const note = input.trim();
    if (note || pendingReceipt) stopSpeech();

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

  async function startCallReceiptScan(file: File) {
    if (!callModeRef.current) return;
    if (isScanningOcr || isRecording || isTranscribing || isLoading) return;
    if (!file.type.startsWith("image/")) {
      toastError("File harus berupa gambar (JPG, PNG, atau WebP).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toastError("Ukuran gambar maksimal 8 MB.");
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      toastError(
        "Scan struk butuh koneksi internet untuk mengirim ke Nata. Sambungkan internet dulu ya."
      );
      return;
    }

    stopSpeech();
    const requestId = callOcrRequestIdRef.current + 1;
    callOcrRequestIdRef.current = requestId;
    const previewUrl = URL.createObjectURL(file);
    setCallScanPreviewUrl(previewUrl);
    setIsScanningOcr(true);
    setOcrProgress({ status: "Membaca struk...", progress: 8 });

    try {
      const extracted = await extractReceiptText(file, (info) => {
        if (callOcrRequestIdRef.current === requestId) {
          setOcrProgress(info);
        }
      });
      if (callOcrRequestIdRef.current !== requestId) {
        URL.revokeObjectURL(previewUrl);
        return;
      }
      const hiddenPayload = `[HASIL OCR STRUK]\n${extracted}`;
      setIsScanningOcr(false);
      setOcrProgress(null);
      // previewUrl tetap hidup karena dipakai bubble gambar di riwayat chat.
      setCallScanPreviewUrl(null);
      pendingVoiceReplyRef.current = true;
      await sendMessage(hiddenPayload, {
        localImageUrl: previewUrl,
        displayContent: "Tolong catat struk ini ya",
        skipTypewriter: true,
        voiceMode: true,
      });
    } catch (err) {
      if (callOcrRequestIdRef.current !== requestId) {
        URL.revokeObjectURL(previewUrl);
        return;
      }
      setIsScanningOcr(false);
      setOcrProgress(null);
      setCallScanPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      toastError(
        err instanceof Error ? err.message : "Gagal membaca teks dari struk."
      );
    }
  }

  function handleCallFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void startCallReceiptScan(file);
  }

  function cancelCallReceiptScan() {
    callOcrRequestIdRef.current += 1;
    setIsScanningOcr(false);
    setOcrProgress(null);
    setCallScanPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }

  function handleEnterVideoCall() {
    pendingVoiceReplyRef.current = false;
    enterVideoCall();
  }

  function handleEndVideoCall() {
    pendingVoiceReplyRef.current = false;
    callOcrRequestIdRef.current += 1;
    setIsScanningOcr(false);
    setOcrProgress(null);
    setCallScanPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    endVideoCall();
  }

  const latestUserForCall = [...messages]
    .reverse()
    .find((m) => m.role === "user");
  const callUserCaption =
    latestUserForCall?.displayContent ?? latestUserForCall?.content ?? "";
  const composerOrbStateClass = isRecording
    ? "is-listening"
    : isTranscribing ||
        isLoading ||
        aiState === "thinking" ||
        aiState === "searching" ||
        aiState === "typing"
      ? "is-processing"
      : speechStatus !== "idle"
        ? "is-speaking"
        : "is-idle";

  const pendingDraftMessage =
    [...messages]
      .reverse()
      .find((m) => {
        if (m.role !== "assistant" || m.isError) return false;
        const acts = m.actions?.length
          ? m.actions
          : m.action
            ? [m.action]
            : [];
        if (acts.length === 0) return false;
        return acts.some(
          (_, idx) =>
            (m.cardStatuses?.[idx] ?? m.cardStatus ?? "pending") === "pending"
        );
      }) ?? null;

  if (callMode && typeof document !== "undefined") {
    return (
      <>
        {createPortal(
          <NataVideoCallOverlay
            name={buddyConfig.name}
            config={buddyConfig}
            mood={isRecording ? "happy" : headerVisual.mood}
            reaction={isRecording ? null : headerVisual.reaction}
            idleMicro={isRecording ? "sparkle-eyes" : headerVisual.idleMicro}
            aiState={aiState}
            isListening={isRecording}
            isTranscribing={isTranscribing}
            isLoading={isLoading}
            speechStatus={speechStatus}
            speechProgress={speechProgress}
            recordingSeconds={recordingSeconds}
            maxRecordingSeconds={Math.ceil(MAX_CALL_RECORDING_MS / 1000)}
            speechText={activeSpeechText}
            interimTranscript={interimTranscript}
            pttHeld={callPttHeld}
            pttDisabled={isLoading || isTranscribing || isScanningOcr}
            micPermission={callMicPermission}
            speakerEnabled={callSpeakerEnabled}
            isOnline={isOnline}
            userCaption={callUserCaption}
            pendingDraftMessage={pendingDraftMessage}
            isScanningOcr={isScanningOcr}
            ocrProgress={ocrProgress}
            scanPreviewUrl={callScanPreviewUrl}
            onBeforeScan={() => {
              stopSpeech();
              cancelRecognition();
            }}
            onPickReceiptFile={() => callFileInputRef.current?.click()}
            onReceiptCaptured={(file) => {
              void startCallReceiptScan(file);
            }}
            onCancelOcr={cancelCallReceiptScan}
            onPttStart={startPtt}
            onPttEnd={endPtt}
            onToggleSpeaker={toggleSpeaker}
            onEndCall={handleEndVideoCall}
          />,
          document.body
        )}
        <input
          ref={callFileInputRef}
          type="file"
          accept="image/*"
          onChange={handleCallFileChange}
          className="hidden"
        />
      </>
    );
  }

  return (
    <>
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
            onClick={() => {
              stopSpeech();
              clearMessages();
            }}
            title="Mulai percakapan baru"
            aria-label="Mulai percakapan baru"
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
        {messages.map((msg, msgIndex) => (
          <NataChatMessageItem
            key={msg.id}
            msg={msg}
            isLatestMessage={msgIndex === messages.length - 1}
            isLoading={isLoading}
            hasPendingReceipt={Boolean(pendingReceipt)}
            isScanningOcr={isScanningOcr}
            isVoiceBusy={isVoiceBusy}
            compact={compact}
            userFirstName={userFirstName}
            buddyName={buddyConfig.name}
            onFinishStreaming={handleFinishStreaming}
            onImageClick={handleImageClick}
            onPlaySpeech={handlePlaySpeech}
            onSelectPrompt={handleSelectPrompt}
            onCloseWidget={handleCloseWidget}
          />
        ))}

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
            onSelect={handleSelectPrompt}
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
              onClick={cancelRecognition}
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

      {/* Nata speaking indicator */}
      {speechStatus !== "idle" && (
        <div className="mx-3 mb-2 flex items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs">
          <span className="inline-flex items-center gap-2 font-medium text-sky-400">
            {speechStatus === "loading" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
            {speechStatus === "loading"
              ? "Menyiapkan suara Nata..."
              : "Nata sedang bicara..."}
          </span>
          <button
            type="button"
            onClick={stopSpeech}
            className="rounded-md px-2 py-1 text-[11px] font-medium text-sky-300 transition hover:bg-sky-500/15"
          >
            Hentikan
          </button>
        </div>
      )}

      {/* Pill Composer */}
      <div className="shrink-0 border-t border-border bg-card">
        <form
          onSubmit={handleSubmit}
          data-nata-composer="true"
          className={`bg-card ${compact ? "px-3 pb-3 pt-2" : "px-3 pb-3 pt-2 sm:px-6 sm:pb-3.5"}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="flex flex-col rounded-[26px] border border-border bg-background p-1.5 shadow-sm transition focus-within:border-emerald-500/60 focus-within:ring-2 focus-within:ring-emerald-500/10">
            {/* Context chip: preview struk di dalam pill */}
            {pendingReceipt && !isScanningOcr && (
              <div className="mb-1.5 flex items-center gap-2 rounded-2xl bg-muted/50 px-2 py-1.5">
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
                    className="h-8 w-8 object-cover"
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    {pendingReceipt.file.name || "Foto struk"}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">
                    Siap dikirim ke {buddyConfig.name} (diproses lokal)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => clearPendingReceipt(true)}
                  aria-label="Hapus gambar"
                  className="rounded-lg p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-1">
              {/* Tombol +: menu scan struk (kamera / file) */}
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
                          openReceiptCamera();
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
                  aria-label="Scan struk (Kamera atau File)"
                  data-guide-target="scan-receipt"
                  aria-expanded={scanMenuOpen}
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-45 ${
                    scanMenuOpen
                      ? "bg-emerald-500/10 text-emerald-500"
                      : "text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-500"
                  }`}
                >
                  {isScanningOcr ? (
                    <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
                  ) : (
                    <ScanText className="h-5 w-5" />
                  )}
                </button>
              </div>

              {sttSupported && (
                <button
                  type="button"
                  onClick={toggleRecognition}
                  disabled={
                    isLoading || isScanningOcr || isTranscribing || !isOnline
                  }
                  title={
                    isRecording
                      ? "Selesai bicara"
                      : isTranscribing
                        ? "Menyelesaikan transkripsi..."
                        : !isOnline
                          ? "Offline — pengenalan suara browser butuh internet"
                          : "Bicara ke Nata (pakai pengenalan suara browser)"
                  }
                  aria-label={
                    isRecording
                      ? "Selesai merekam suara"
                      : "Rekam suara untuk Nata"
                  }
                  aria-pressed={isRecording}
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-45 ${
                    isRecording
                      ? "bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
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
                        : "Ask Nata AI"
                }
                disabled={isLoading || isScanningOcr || isVoiceBusy}
                className="max-h-32 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-1.5 py-2.5 text-base leading-5 text-foreground placeholder:text-muted-foreground outline-none disabled:opacity-60 sm:text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              />

              {sttSupported && !input.trim() && !pendingReceipt ? (
                <button
                  type="button"
                  onClick={handleEnterVideoCall}
                  disabled={
                    isLoading ||
                    isScanningOcr ||
                    isRecording ||
                    isTranscribing ||
                    !isOnline
                  }
                  title="Video Call Nata"
                  aria-label="Mulai panggilan video Nata"
                  className={`nata-composer-orb ${composerOrbStateClass} inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition active:scale-95 disabled:cursor-not-allowed ${
                    !isOnline
                      ? "opacity-45"
                      : composerOrbStateClass === "is-idle"
                        ? "disabled:opacity-45"
                        : ""
                  }`}
                >
                  <Video className="h-5 w-5" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={
                    (!input.trim() && !pendingReceipt) ||
                    isLoading ||
                    isScanningOcr ||
                    isVoiceBusy
                  }
                  aria-label="Kirim pesan"
                  data-guide-target="send-message"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </form>
      </div>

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

      {scannerOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <NataReceiptCamera
            onCapture={(file) => {
              setScannerOpen(false);
              selectReceiptFile(file);
            }}
            onPickFile={() => {
              setScannerOpen(false);
              fileInputRef.current?.click();
            }}
            onClose={() => setScannerOpen(false)}
          />,
          document.body
        )}
    </>
  );
}
