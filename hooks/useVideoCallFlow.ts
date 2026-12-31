"use client";

import { useEffect, useRef, useState } from "react";
import { toastError } from "@/lib/toast";
import { MAX_CALL_RECORDING_MS } from "@/lib/speechToText";

export type CallMicPermission = "requesting" | "granted" | "denied";

type ToneSequenceNote = {
  frequency: number;
  offset: number;
  duration: number;
};

let sharedAudioContext: AudioContext | null = null;

function triggerHaptic(durationMs: number) {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return;
  }
  try {
    navigator.vibrate(durationMs);
  } catch {
    // Abaikan bila getaran tidak diizinkan.
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (sharedAudioContext && sharedAudioContext.state !== "closed") {
    return sharedAudioContext;
  }
  const audioWindow = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const AudioContextCtor =
    audioWindow.AudioContext ?? audioWindow.webkitAudioContext;
  if (!AudioContextCtor) return null;
  try {
    sharedAudioContext = new AudioContextCtor();
    return sharedAudioContext;
  } catch {
    return null;
  }
}

/** Memainkan rangkaian nada pendek (Web Audio) untuk feedback UI panggilan. */
function playToneSequence(notes: ToneSequenceNote[], peakGain = 0.055) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const schedule = () => {
    if (ctx.state === "closed") return;
    try {
      const now = ctx.currentTime;
      notes.forEach((note) => {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        const startAt = now + note.offset;
        const endAt = startAt + note.duration;
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(note.frequency, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(peakGain, startAt + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.start(startAt);
        oscillator.stop(endAt);
      });
    } catch {
      // Abaikan bila audio feedback gagal diputar.
    }
  };

  // Di mobile (terutama Android/iOS) AudioContext sering mulai dalam state
  // suspended sampai di-resume dari gesture user. Tanpa resume(), suara tidak
  // akan pernah terdengar walau oscillator sudah dijadwalkan.
  if (ctx.state === "suspended") {
    try {
      const resumeResult = ctx.resume();
      if (resumeResult && typeof resumeResult.then === "function") {
        resumeResult.then(schedule).catch(() => undefined);
      } else {
        schedule();
      }
    } catch {
      schedule();
    }
    return;
  }
  schedule();
}

function playPttTone(tone: "start" | "stop") {
  if (tone === "start") {
    playToneSequence([{ frequency: 740, offset: 0, duration: 0.09 }]);
  } else {
    playToneSequence(
      [{ frequency: 480, offset: 0, duration: 0.09 }],
      0.045
    );
  }
}

function playCallTone(tone: "start" | "end") {
  if (tone === "start") {
    // Chime naik saat panggilan dimulai.
    playToneSequence([
      { frequency: 523.25, offset: 0, duration: 0.12 },
      { frequency: 783.99, offset: 0.13, duration: 0.16 },
    ]);
  } else {
    // Chime turun saat panggilan diakhiri.
    playToneSequence([
      { frequency: 659.25, offset: 0, duration: 0.12 },
      { frequency: 440, offset: 0.13, duration: 0.18 },
    ]);
  }
}

export type UseVideoCallFlowOptions = {
  sttSupported: boolean;
  isOnline: boolean;
  isLoading: boolean;
  isScanningOcr: boolean;
  isRecording: boolean;
  isTranscribing: boolean;
  stopSpeech: () => void;
  cancelRecognition: () => void;
  stopRecognition: () => void;
  startRecognition: (options?: {
    continuous?: boolean;
    maxDurationMs?: number;
  }) => boolean;
};

export function useVideoCallFlow(options: UseVideoCallFlowOptions) {
  const [callMode, setCallMode] = useState(false);
  const [callPttHeld, setCallPttHeld] = useState(false);
  const [callMicPermission, setCallMicPermission] =
    useState<CallMicPermission>("requesting");
  const [callSpeakerEnabled, setCallSpeakerEnabled] = useState(true);

  const callModeRef = useRef(false);
  const callPttHeldRef = useRef(false);
  const callSpeakerEnabledRef = useRef(true);

  const {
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
  } = options;

  // Kunci scroll halaman saat overlay panggilan aktif.
  useEffect(() => {
    if (!callMode) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [callMode]);

  function requestCallMicPermission() {
    setCallMicPermission("requesting");
    if (
      typeof navigator === "undefined" ||
      typeof navigator.mediaDevices?.getUserMedia !== "function"
    ) {
      setCallMicPermission("granted");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        stream.getTracks().forEach((track) => track.stop());
        setCallMicPermission("granted");
      })
      .catch((err) => {
        setCallMicPermission("denied");
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError" || name === "SecurityError") {
          toastError(
            "Izin mikrofon ditolak. Aktifkan izin mikrofon di browser lalu masuk panggilan lagi ya."
          );
        } else if (name === "NotFoundError") {
          toastError("Mikrofon tidak ditemukan di perangkat ini.");
        } else {
          toastError("Gagal mengakses mikrofon untuk panggilan. Coba lagi ya.");
        }
      });
  }

  function enterVideoCall() {
    if (!sttSupported) return;
    if (!isOnline) {
      toastError(
        "Mode panggilan butuh koneksi internet. Sambungkan internet dulu ya."
      );
      return;
    }
    callModeRef.current = true;
    setCallMode(true);
    callPttHeldRef.current = false;
    setCallPttHeld(false);
    callSpeakerEnabledRef.current = true;
    setCallSpeakerEnabled(true);
    playCallTone("start");
    stopSpeech();
    requestCallMicPermission();
  }

  function endVideoCall() {
    callModeRef.current = false;
    setCallMode(false);
    callPttHeldRef.current = false;
    setCallPttHeld(false);
    callSpeakerEnabledRef.current = true;
    setCallSpeakerEnabled(true);
    playCallTone("end");
    cancelRecognition();
    stopSpeech();
  }

  function startPtt() {
    if (!callModeRef.current) return;
    if (callPttHeldRef.current) return;
    if (callMicPermission !== "granted") return;
    if (isLoading || isTranscribing || isScanningOcr) return;
    callPttHeldRef.current = true;
    setCallPttHeld(true);
    triggerHaptic(18);
    if (callSpeakerEnabledRef.current) playPttTone("start");
    const started = startRecognition({
      continuous: true,
      maxDurationMs: MAX_CALL_RECORDING_MS,
    });
    if (!started) {
      callPttHeldRef.current = false;
      setCallPttHeld(false);
    }
  }

  function endPtt() {
    if (!callPttHeldRef.current) return;
    callPttHeldRef.current = false;
    setCallPttHeld(false);
    triggerHaptic(10);
    if (callSpeakerEnabledRef.current) playPttTone("stop");
    stopRecognition();
  }

  function toggleSpeaker() {
    const next = !callSpeakerEnabledRef.current;
    callSpeakerEnabledRef.current = next;
    setCallSpeakerEnabled(next);
    if (!next) stopSpeech();
  }

  // Held hanya dianggap aktif bila sesi rekam/transkripsi masih berjalan.
  // Jika sesi gagal mulai / berakhir sendiri, UI otomatis kembali idle.
  const activePttHeld = callPttHeld && (isRecording || isTranscribing);

  return {
    callMode,
    callPttHeld: activePttHeld,
    callMicPermission,
    callSpeakerEnabled,
    enterVideoCall,
    endVideoCall,
    startPtt,
    endPtt,
    toggleSpeaker,
  };
}
