"use client";

import {
  Loader2,
  Mic,
  PhoneOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { NataBuddyAvatar } from "@/components/buddy/NataBuddyAvatar";
import { TransactionApprovalCard } from "@/components/assistant/TransactionApprovalCard";
import { TransferApprovalCard } from "@/components/assistant/TransferApprovalCard";
import type { AssistantMessage, BuddyAIState } from "@/lib/types/assistant";
import type {
  BuddyConfig,
  BuddyIdleMicroId,
  BuddyMoodId,
  BuddyReactionId,
} from "@/lib/types/buddy";

type Props = {
  name: string;
  config: BuddyConfig;
  mood: BuddyMoodId;
  reaction: BuddyReactionId;
  idleMicro: BuddyIdleMicroId;
  aiState: BuddyAIState;
  isListening: boolean;
  isTranscribing: boolean;
  isLoading: boolean;
  speechStatus: "idle" | "loading" | "playing";
  speechProgress: number;
  recordingSeconds: number;
  maxRecordingSeconds: number;
  speechText: string;
  interimTranscript: string;
  pttHeld: boolean;
  pttDisabled: boolean;
  micPermission: "requesting" | "granted" | "denied";
  speakerEnabled: boolean;
  isOnline: boolean;
  userCaption: string;
  pendingDraftMessage?: AssistantMessage | null;
  onPttStart: () => void;
  onPttEnd: () => void;
  onToggleSpeaker: () => void;
  onEndCall: () => void;
};

export function NataVideoCallOverlay({
  name,
  config,
  mood,
  reaction,
  idleMicro,
  aiState,
  isListening,
  isTranscribing,
  isLoading,
  speechStatus,
  speechProgress,
  recordingSeconds,
  maxRecordingSeconds,
  speechText,
  interimTranscript,
  pttHeld,
  pttDisabled,
  micPermission,
  speakerEnabled,
  isOnline,
  userCaption,
  pendingDraftMessage,
  onPttStart,
  onPttEnd,
  onToggleSpeaker,
  onEndCall,
}: Props) {
  const formatClock = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${String(secs).padStart(2, "0")}`;
  };

  const isThinking =
    isLoading || aiState === "thinking" || aiState === "searching";
  const isSpeaking = speechStatus !== "idle";
  const orbActive = pttHeld || isListening;
  const orbDisabled = pttDisabled || micPermission !== "granted";

  let statusLabel = "Tahan bola hijau untuk bicara";
  let statusTone = "text-white/75";
  if (!isOnline) {
    statusLabel = "Offline — sambungkan internet";
    statusTone = "text-amber-300";
  } else if (micPermission === "requesting") {
    statusLabel = "Menunggu izin mikrofon...";
    statusTone = "text-amber-300";
  } else if (micPermission === "denied") {
    statusLabel = "Izin mikrofon ditolak";
    statusTone = "text-rose-300";
  } else if (isListening) {
    statusLabel = `Mendengarkan... ${formatClock(recordingSeconds)} / ${formatClock(maxRecordingSeconds)} · lepaskan untuk mengirim`;
    statusTone = "text-rose-300";
  } else if (isTranscribing) {
    statusLabel = "Mengubah suara jadi teks...";
    statusTone = "text-emerald-300";
  } else if (isThinking) {
    statusLabel = `${name} lagi berpikir...`;
    statusTone = "text-emerald-300";
  } else if (aiState === "typing") {
    statusLabel = `${name} lagi mengetik...`;
    statusTone = "text-emerald-300";
  } else if (speechStatus === "loading") {
    statusLabel = `${name} lagi menyiapkan suara...`;
    statusTone = "text-sky-300";
  } else if (speechStatus === "playing") {
    statusLabel = `${name} sedang bicara...`;
    statusTone = "text-sky-300";
  }

  const callAiState: BuddyAIState = isListening
    ? null
    : isTranscribing
      ? "searching"
      : isThinking
        ? "thinking"
        : aiState;
  const callMood = isListening ? "happy" : mood;
  const callReaction = isListening ? null : reaction;
  const callIdleMicro: BuddyIdleMicroId = isListening
    ? "sparkle-eyes"
    : isSpeaking || isThinking
      ? null
      : idleMicro;

  const draftActions =
    pendingDraftMessage && pendingDraftMessage.actions?.length
      ? pendingDraftMessage.actions
      : pendingDraftMessage?.action
        ? [pendingDraftMessage.action]
        : [];
  const hasPendingDraft = draftActions.length > 0;

  const showUserCaption = isListening || isTranscribing;
  // Saat PTT baru dimulai, jangan tampilkan transkrip user sebelumnya;
  // hanya interim dari sesi yang sedang berjalan (atau placeholder).
  const shownUserText = isListening ? interimTranscript : "";

  // Subtitle sinkron dengan suara, dengan sedikit lead (~8%) agar teks
  // muncul sedikit lebih cepat dari ucapan tanpa terasa mendahului jauh.
  const SUBTITLE_LEAD_RATIO = 0.08;
  const speechWords = speechText ? speechText.split(/\s+/).filter(Boolean) : [];
  const visibleWordCount =
    speechStatus === "playing"
      ? Math.max(
          0,
          Math.ceil(
            Math.min(1, Math.max(0, speechProgress) + SUBTITLE_LEAD_RATIO) *
              speechWords.length
          )
        )
      : speechWords.length;
  const hasSpeechSubtitle =
    speechStatus !== "loading" && speechWords.length > 0;
  // Subtitle hanya tampil dari teks yang benar-benar sedang/telah dibacakan,
  // bukan dari balasan yang masih streaming sebelum TTS mulai.
  const showAssistantCaption =
    !isListening && !isTranscribing && !isLoading && hasSpeechSubtitle;

  const orbHint =
    micPermission === "requesting"
      ? "Izinkan akses mikrofon dulu ya..."
      : micPermission === "denied"
        ? "Izin mikrofon ditolak — aktifkan di pengaturan browser lalu masuk panggilan lagi"
        : isListening
          ? `Lepaskan untuk mengirim (${formatClock(recordingSeconds)} / ${formatClock(maxRecordingSeconds)})`
          : pttDisabled
            ? isThinking
              ? `${name} sedang menjawab...`
              : "Tunggu sebentar..."
            : speechStatus === "playing"
              ? "Tahan untuk memotong & bicara"
              : "Tahan bola hijau untuk bicara";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Panggilan suara ${name}`}
      className="fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col overflow-hidden bg-[#06110d] text-white"
    >
      {/* Background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
      >
        <div className="absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="absolute bottom-0 left-0 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="absolute right-0 top-1/3 h-72 w-72 rounded-full bg-emerald-400/10 blur-3xl" />
      </div>

      <header className="relative z-10 flex shrink-0 items-center justify-between gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-medium text-white/85">
          <span
            className={`h-2 w-2 rounded-full ${
              isSpeaking
                ? "animate-pulse bg-sky-400"
                : orbActive
                  ? "animate-ping bg-rose-400"
                  : "bg-emerald-400"
            }`}
          />
          Panggilan {name}
        </span>
      </header>

      <main className="relative z-10 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-4 py-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div
          className={`mx-auto flex min-h-full w-full max-w-md flex-col items-center justify-center py-2 ${
            hasPendingDraft ? "gap-2.5" : "gap-4"
          }`}
        >
        {/* Avatar stage */}
        <div className="relative flex shrink-0 items-center justify-center">
          {(orbActive || isSpeaking) && (
            <>
              <span
                className={`nata-call-ring pointer-events-none absolute -inset-1.5 rounded-full border-2 ${
                  isSpeaking ? "border-sky-400/60" : "border-rose-400/60"
                }`}
              />
              <span
                className={`nata-call-ring pointer-events-none absolute -inset-1.5 rounded-full border-2 ${
                  isSpeaking ? "border-sky-300/40" : "border-rose-300/40"
                }`}
                style={{ animationDelay: "0.6s" }}
              />
            </>
          )}
          <div
            className={`relative overflow-hidden rounded-full border-4 bg-emerald-50/95 shadow-[0_0_60px_rgba(16,185,129,0.25)] ${
              hasPendingDraft
                ? "h-24 w-24 sm:h-52 sm:w-52 md:h-64 md:w-64"
                : "h-52 w-52 sm:h-64 sm:w-64 md:h-72 md:w-72"
            } ${
              isSpeaking
                ? "border-sky-400/70"
                : orbActive
                  ? "border-rose-400/70"
                  : "border-emerald-400/60"
            }`}
          >
            <NataBuddyAvatar
              config={config}
              mood={callMood}
              reaction={callReaction}
              idleMicro={callIdleMicro}
              aiState={callAiState}
              talking={speechStatus === "playing"}
              className="block h-full w-full"
            />
          </div>
        </div>

        <div className="text-center">
          <p
            className={`font-semibold tracking-tight text-white ${
              hasPendingDraft ? "text-base sm:text-xl" : "text-lg sm:text-xl"
            }`}
          >
            {name} AI
          </p>
          <p
            className={`inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs font-medium ${
              hasPendingDraft ? "mt-1" : "mt-1.5"
            } ${statusTone}`}
          >
            {(isTranscribing || isThinking || speechStatus === "loading") && (
              <Loader2 className="h-3 w-3 animate-spin" />
            )}
            {statusLabel}
          </p>
        </div>

        {/* Live captions (disembunyikan sementara saat draf tampil agar rapi) */}
        {!hasPendingDraft && (
        <div className="w-full max-w-md space-y-2 text-center">
          {showUserCaption && (
            <p className="text-sm italic text-white/80">
              {shownUserText
                ? `“${shownUserText}”`
                : isListening
                  ? "Silakan bicara..."
                  : "Mengubah suara jadi teks..."}
            </p>
          )}
          {!showUserCaption && userCaption && !isThinking && (
            <p className="truncate text-[11px] text-white/45">
              Kamu: {userCaption}
            </p>
          )}
          {showAssistantCaption && (
            <div
              aria-live="polite"
              className="mx-auto max-h-36 overflow-x-hidden overflow-y-auto rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-2.5 text-sm leading-relaxed text-white/90 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {speechWords.map((word, index) => (
                <span
                  key={`${index}-${word}`}
                  className={
                    index < visibleWordCount
                      ? "text-white/95 transition-opacity duration-100"
                      : "text-transparent"
                  }
                >
                  {word}{" "}
                </span>
              ))}
            </div>
          )}
        </div>
        )}

        {/* Pending financial drafts stay visible and require manual approval */}
        {hasPendingDraft && pendingDraftMessage && (
          <div className="w-full max-w-sm shrink-0">
            <p className="mb-1 text-center text-[10px] text-amber-200/90">
              Draf menunggu persetujuan — periksa lalu setujui manual:
            </p>
            <div className="space-y-1.5 rounded-xl bg-background p-1.5 text-foreground shadow-2xl">
              {draftActions.map((act, idx) => {
                const cardStatus =
                  pendingDraftMessage.cardStatuses?.[idx] ??
                  pendingDraftMessage.cardStatus ??
                  "pending";
                return act.type === "create_transfer" ? (
                  <TransferApprovalCard
                    key={`${pendingDraftMessage.id}-call-card-${idx}`}
                    messageId={pendingDraftMessage.id}
                    cardIndex={idx}
                    draft={act}
                    status={cardStatus}
                    compact
                  />
                ) : (
                  <TransactionApprovalCard
                    key={`${pendingDraftMessage.id}-call-card-${idx}`}
                    messageId={pendingDraftMessage.id}
                    cardIndex={idx}
                    draft={act}
                    status={cardStatus}
                    compact
                  />
                );
              })}
            </div>
          </div>
        )}
        </div>
      </main>

      <footer className="relative z-10 shrink-0 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-sm flex-col items-center gap-2.5">
          <p className="text-center text-[11px] text-white/65">{orbHint}</p>
          <div className="flex items-center justify-center gap-9">
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleSpeaker}
                aria-pressed={speakerEnabled}
                aria-label={
                  speakerEnabled
                    ? "Matikan suara Nata"
                    : "Nyalakan suara Nata"
                }
                title={
                  speakerEnabled
                    ? "Matikan suara Nata"
                    : "Nyalakan suara Nata"
                }
                className={`inline-flex h-12 w-12 items-center justify-center rounded-full border transition active:scale-95 sm:h-14 sm:w-14 ${
                  speakerEnabled
                    ? "border-white/15 bg-white/10 text-white hover:bg-white/15"
                    : "border-rose-400/50 bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
                }`}
              >
                {speakerEnabled ? (
                  <Volume2 className="h-5 w-5" />
                ) : (
                  <VolumeX className="h-5 w-5" />
                )}
              </button>
              <span className="text-[11px] text-white/65">
                {speakerEnabled ? "Suara" : "Suara mati"}
              </span>
            </div>

            {/* Push-to-talk orb: tahan untuk bicara, lepaskan untuk kirim */}
            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  if (orbDisabled) return;
                  e.preventDefault();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Abaikan jika pointer capture tidak didukung.
                  }
                  onPttStart();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  onPttEnd();
                }}
                onPointerCancel={() => onPttEnd()}
                onLostPointerCapture={() => onPttEnd()}
                onContextMenu={(e) => e.preventDefault()}
                onKeyDown={(e) => {
                  if (orbDisabled) return;
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    if (!e.repeat) onPttStart();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === " " || e.key === "Enter") {
                    e.preventDefault();
                    onPttEnd();
                  }
                }}
                disabled={orbDisabled}
                aria-label={
                  orbActive
                    ? "Lepaskan untuk mengirim suara"
                    : "Tahan untuk bicara"
                }
                title="Tahan untuk bicara (push to talk)"
                className={`nata-ptt-orb relative inline-flex h-20 w-20 touch-none select-none items-center justify-center rounded-full text-white transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 sm:h-24 sm:w-24 ${
                  orbActive ? "is-active" : "hover:scale-105"
                }`}
              >
                {orbDisabled ? (
                  <Loader2 className="h-7 w-7 animate-spin" />
                ) : (
                  <Mic className="h-7 w-7 sm:h-8 sm:w-8" />
                )}
              </button>
              <span className="text-[11px] font-medium text-emerald-300">
                {orbActive ? "Lepaskan" : "Tahan untuk bicara"}
              </span>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={onEndCall}
                aria-label="Akhiri panggilan"
                title="Akhiri panggilan"
                className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-red-400/50 bg-red-500 text-white shadow-lg shadow-red-500/30 transition hover:bg-red-600 active:scale-95 sm:h-14 sm:w-14"
              >
                <PhoneOff className="h-5 w-5" />
              </button>
              <span className="text-[11px] text-white/65">Akhiri</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
