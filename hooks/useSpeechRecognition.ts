"use client";

import { useEffect, useRef, useState } from "react";
import {
  createSpeechRecognitionSession,
  isSpeechToTextSecureContext,
  isSpeechToTextSupported,
  MAX_SPEECH_RECORDING_MS,
  type SpeechRecognitionSession,
} from "@/lib/speechToText";
import { toastError } from "@/lib/toast";

export type UseSpeechRecognitionOptions = {
  onFinalTranscript: (text: string) => void;
  /** Dipanggil tepat sebelum sesi baru dimulai (mis. untuk menghentikan TTS). */
  beforeStart?: () => void;
  /** Guard tambahan (mis. jangan mulai saat AI masih memproses). */
  canStart?: () => boolean;
};

/**
 * Web Speech API (STT) untuk Nata: deteksi dukungan, rekam maks 15 detik,
 * watchdog bila browser tidak mengirim onend, dan mode continuous untuk PTT.
 */
export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions
) {
  const [sttSupported, setSttSupported] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");

  const optionsRef = useRef(options);
  const isRecordingRef = useRef(false);
  const isTranscribingRef = useRef(false);

  const speechRecognitionRef = useRef<SpeechRecognitionSession | null>(null);
  const recordingStartedAtRef = useRef(0);
  const recordingTimerRef = useRef<number | null>(null);
  const voiceStopWatchdogRef = useRef<number | null>(null);
  const interimTranscriptRef = useRef("");
  const finalDeliveredRef = useRef(false);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    isRecordingRef.current = isRecording;
    isTranscribingRef.current = isTranscribing;
  }, [isRecording, isTranscribing]);

  useEffect(() => {
    queueMicrotask(() => {
      // Tombol mikrofon hanya tampil jika browser mendukung Web Speech API
      // DAN halaman berjalan di secure context (HTTPS atau localhost).
      setSttSupported(
        isSpeechToTextSupported() && isSpeechToTextSecureContext()
      );
    });
  }, []);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current !== null) {
        window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      if (voiceStopWatchdogRef.current !== null) {
        window.clearTimeout(voiceStopWatchdogRef.current);
        voiceStopWatchdogRef.current = null;
      }
      const session = speechRecognitionRef.current;
      speechRecognitionRef.current = null;
      session?.abort();
    };
  }, []);

  function clearRecordingTimer() {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }

  function clearVoiceStopWatchdog() {
    if (voiceStopWatchdogRef.current !== null) {
      window.clearTimeout(voiceStopWatchdogRef.current);
      voiceStopWatchdogRef.current = null;
    }
  }

  function resetVoiceState() {
    clearRecordingTimer();
    clearVoiceStopWatchdog();
    speechRecognitionRef.current = null;
    interimTranscriptRef.current = "";
    finalDeliveredRef.current = false;
    setIsRecording(false);
    setRecordingSeconds(0);
    setIsTranscribing(false);
    setInterimTranscript("");
  }

  function stopRecognition() {
    const session = speechRecognitionRef.current;
    if (!session) return;
    // Hentikan timer dulu supaya stop() tidak dipanggil berulang setiap tick
    // saat menunggu event onend/teks final dari browser.
    clearRecordingTimer();
    clearVoiceStopWatchdog();
    // Tetap di state sibuk sampai event onend datang dan teks final masuk.
    setIsRecording(false);
    setIsTranscribing(true);
    try {
      session.stop();
    } catch {
      // Diabaikan: watchdog di bawah akan membereskan state.
    }

    // Pengaman jika browser tidak pernah mengirim onend setelah stop()
    // (mis. webview bermasalah): jangan sampai UI terkunci selamanya.
    const sessionAtStop = session;
    voiceStopWatchdogRef.current = window.setTimeout(() => {
      if (speechRecognitionRef.current !== sessionAtStop) return;
      speechRecognitionRef.current = null;
      try {
        sessionAtStop.abort();
      } catch {
        // Abaikan.
      }
      const pendingText = interimTranscriptRef.current.trim();
      if (!finalDeliveredRef.current && pendingText) {
        optionsRef.current.onFinalTranscript(pendingText);
      } else if (!finalDeliveredRef.current) {
        toastError(
          "Proses pengenalan suara terlalu lama. Coba lagi atau ketik pesanmu manual ya."
        );
      }
      resetVoiceState();
    }, 5000);
  }

  function cancelRecognition() {
    const session = speechRecognitionRef.current;
    speechRecognitionRef.current = null;
    clearVoiceStopWatchdog();
    try {
      session?.abort();
    } catch {
      // Abaikan: sesi mungkin sudah berhenti lebih dulu.
    }
    resetVoiceState();
  }

  function startRecognition(opts?: {
    continuous?: boolean;
    maxDurationMs?: number;
  }): boolean {
    if (isRecordingRef.current || isTranscribingRef.current) return false;
    if (optionsRef.current.canStart && !optionsRef.current.canStart()) {
      return false;
    }
    if (!isSpeechToTextSupported()) {
      toastError(
        "Browser ini belum mendukung pengenalan suara. Silakan ketik pesanmu ya."
      );
      return false;
    }
    if (!isSpeechToTextSecureContext()) {
      toastError(
        "Mikrofon hanya bisa dipakai lewat HTTPS atau localhost. Alamat HTTP seperti http://IP-LAN:3000 tidak diizinkan browser untuk mikrofon, jadi popup izin tidak muncul."
      );
      return false;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      toastError(
        "Pengenalan suara browser butuh koneksi internet. Sambungkan internet atau ketik pesanmu manual ya."
      );
      return false;
    }

    const maxDurationMs = Math.max(
      1000,
      opts?.maxDurationMs ?? MAX_SPEECH_RECORDING_MS
    );
    optionsRef.current.beforeStart?.();
    clearRecordingTimer();
    clearVoiceStopWatchdog();
    interimTranscriptRef.current = "";
    finalDeliveredRef.current = false;
    setInterimTranscript("");
    setRecordingSeconds(0);

    let session: SpeechRecognitionSession | null = null;
    try {
      session = createSpeechRecognitionSession(
        {
          onInterim: (interim) => {
            if (speechRecognitionRef.current !== session) return;
            interimTranscriptRef.current = interim;
            setInterimTranscript(interim);
          },
          onFinal: (text) => {
            if (speechRecognitionRef.current !== session) return;
            finalDeliveredRef.current = true;
            optionsRef.current.onFinalTranscript(text);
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
        },
        { continuous: opts?.continuous === true }
      );
    } catch (err) {
      console.error("[STT] gagal menyiapkan Web Speech API:", err);
      resetVoiceState();
      toastError(
        "Gagal memulai pengenalan suara. Coba lagi atau ketik pesanmu manual ya."
      );
      return false;
    }

    if (!session) return false;
    speechRecognitionRef.current = session;
    recordingStartedAtRef.current = Date.now();
    setIsRecording(true);

    recordingTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - recordingStartedAtRef.current;
      setRecordingSeconds(
        Math.min(
          Math.ceil(maxDurationMs / 1000),
          Math.floor(elapsed / 1000)
        )
      );
      if (elapsed >= maxDurationMs) {
        stopRecognition();
      }
    }, 250);

    try {
      session.start();
    } catch (err) {
      console.error("[STT] gagal memulai Web Speech API:", err);
      resetVoiceState();
      toastError(
        "Gagal memulai pengenalan suara. Coba lagi atau ketik pesanmu manual ya."
      );
      return false;
    }
    return true;
  }

  function toggleRecognition() {
    if (isRecordingRef.current) {
      stopRecognition();
    } else {
      startRecognition();
    }
  }

  return {
    sttSupported,
    isRecording,
    isTranscribing,
    recordingSeconds,
    interimTranscript,
    startRecognition,
    stopRecognition,
    cancelRecognition,
    toggleRecognition,
  };
}
