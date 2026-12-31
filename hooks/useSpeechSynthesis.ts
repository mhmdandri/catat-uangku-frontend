"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  buildSpeechText,
  getSpeechSynthesisRate,
  isSpeechSynthesisSupported,
  pickIndonesianVoice,
  splitSpeechText,
  waitForSpeechVoices,
} from "@/lib/textToSpeech";
import { toastError } from "@/lib/toast";

export type SpeechStatus = "idle" | "loading" | "playing";

/**
 * TTS bawaan browser (Web Speech Synthesis) untuk membacakan balasan Nata.
 * Subtitle di layar panggilan memakai activeSpeechText + speechProgress yang
 * dihitung dari event onboundary (atau fallback estimasi bila tidak ada).
 */
export function useSpeechSynthesis() {
  const [speechStatus, setSpeechStatus] = useState<SpeechStatus>("idle");
  const [speechProgress, setSpeechProgress] = useState(0);
  const [activeSpeechText, setActiveSpeechText] = useState("");

  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speechRequestIdRef = useRef(0);
  const speechProgressTimerRef = useRef<number | null>(null);
  const speechSafetyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (speechProgressTimerRef.current !== null) {
        window.clearInterval(speechProgressTimerRef.current);
        speechProgressTimerRef.current = null;
      }
      if (speechSafetyTimerRef.current !== null) {
        window.clearTimeout(speechSafetyTimerRef.current);
        speechSafetyTimerRef.current = null;
      }
      speechRequestIdRef.current += 1;
      speechUtteranceRef.current = null;
      if (typeof window !== "undefined" && window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Abaikan.
        }
      }
    };
  }, []);

  const clearSpeechProgressTimer = useCallback(() => {
    if (speechProgressTimerRef.current !== null) {
      window.clearInterval(speechProgressTimerRef.current);
      speechProgressTimerRef.current = null;
    }
  }, []);

  const clearSpeechSafetyTimer = useCallback(() => {
    if (speechSafetyTimerRef.current !== null) {
      window.clearTimeout(speechSafetyTimerRef.current);
      speechSafetyTimerRef.current = null;
    }
  }, []);

  const stopSpeech = useCallback(() => {
    speechRequestIdRef.current += 1;
    clearSpeechProgressTimer();
    clearSpeechSafetyTimer();
    speechUtteranceRef.current = null;
    if (typeof window !== "undefined" && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Abaikan.
      }
    }
    setSpeechStatus("idle");
    setSpeechProgress(0);
    setActiveSpeechText("");
  }, [clearSpeechProgressTimer, clearSpeechSafetyTimer]);

  const speakText = useCallback(
    async (rawText: string) => {
      const speechText = buildSpeechText(rawText);
      if (!speechText) return;
      if (!isSpeechSynthesisSupported()) {
        toastError(
          "Browser ini belum mendukung suara bawaan. Coba pakai Chrome, Edge, atau Safari ya."
        );
        return;
      }

      stopSpeech();
      const requestId = speechRequestIdRef.current;
      setActiveSpeechText(speechText);
      setSpeechProgress(0);
      setSpeechStatus("loading");

      const failSpeech = (message: string, err?: unknown) => {
        if (speechRequestIdRef.current !== requestId) return;
        clearSpeechProgressTimer();
        clearSpeechSafetyTimer();
        speechUtteranceRef.current = null;
        setSpeechStatus("idle");
        setSpeechProgress(0);
        setActiveSpeechText("");
        if (err !== undefined) {
          console.error("[TTS] gagal membacakan balasan Nata:", err);
        }
        toastError(message);
      };

      try {
        const voices = await waitForSpeechVoices(1000);
        if (speechRequestIdRef.current !== requestId) return;
        if (voices.length === 0) {
          failSpeech(
            "Suara bawaan browser belum tersedia di perangkat ini. Coba di Chrome Android atau Safari, atau pasang voice Bahasa Indonesia di sistem."
          );
          return;
        }
        // Beri jeda singkat agar cancel() sebelumnya selesai di Chrome.
        await new Promise((resolve) => window.setTimeout(resolve, 40));
        if (speechRequestIdRef.current !== requestId) return;

        const synth = window.speechSynthesis;
        const voice = pickIndonesianVoice(voices);
        const rate = getSpeechSynthesisRate();
        const chunks = splitSpeechText(speechText);
        const totalChars = Math.max(
          1,
          chunks.reduce((sum, chunk) => sum + chunk.length, 0)
        );
        let chunkIndex = 0;
        let chunkStart = 0;

        const startChunk = () => {
          if (speechRequestIdRef.current !== requestId) return;
          const chunk = chunks[chunkIndex];
          if (!chunk) {
            clearSpeechProgressTimer();
            clearSpeechSafetyTimer();
            speechUtteranceRef.current = null;
            setSpeechProgress(1);
            setSpeechStatus("idle");
            return;
          }

          let boundarySeen = false;
          const chunkStartedAt = Date.now();
          const utterance = new SpeechSynthesisUtterance(chunk);
          utterance.lang = voice?.lang || "id-ID";
          if (voice) utterance.voice = voice;
          utterance.rate = rate;
          utterance.pitch = 1;
          utterance.volume = 1;
          speechUtteranceRef.current = utterance;

          const estimatedDurationMs = Math.max(
            1200,
            (chunk.length / Math.max(0.1, 11 * rate)) * 1000
          );

          const resetSafetyTimer = () => {
            clearSpeechSafetyTimer();
            speechSafetyTimerRef.current = window.setTimeout(() => {
              if (speechRequestIdRef.current !== requestId) return;
              try {
                synth.cancel();
              } catch {
                // Abaikan.
              }
              clearSpeechProgressTimer();
              speechUtteranceRef.current = null;
              setSpeechStatus("idle");
              setSpeechProgress(1);
            }, Math.max(6000, estimatedDurationMs * 2.2 + 5000));
          };

          utterance.onstart = () => {
            if (speechRequestIdRef.current !== requestId) return;
            setSpeechStatus("playing");
          };

          utterance.onboundary = (event) => {
            if (speechRequestIdRef.current !== requestId) return;
            if (typeof event.charIndex === "number") {
              boundarySeen = true;
              clearSpeechProgressTimer();
              const globalChar =
                chunkStart + Math.min(chunk.length, Math.max(0, event.charIndex));
              setSpeechProgress(Math.min(1, globalChar / totalChars));
              resetSafetyTimer();
            }
          };

          const advanceChunk = () => {
            if (speechRequestIdRef.current !== requestId) return;
            clearSpeechProgressTimer();
            chunkStart += chunk.length;
            chunkIndex += 1;
            setSpeechProgress(Math.min(1, chunkStart / totalChars));
            startChunk();
          };

          utterance.onend = advanceChunk;
          utterance.onerror = (event) => {
            if (speechRequestIdRef.current !== requestId) return;
            if (event.error === "interrupted" || event.error === "canceled") {
              return;
            }
            clearSpeechProgressTimer();
            clearSpeechSafetyTimer();
            speechUtteranceRef.current = null;
            setSpeechStatus("idle");
            setSpeechProgress(0);
            setActiveSpeechText("");
            if (event.error === "not-allowed") {
              toastError(
                "Browser memblokir pemutaran suara. Klik tombol Dengarkan pada balasan Nata ya."
              );
            } else if (
              event.error === "language-unavailable" ||
              event.error === "voice-unavailable"
            ) {
              toastError(
                "Suara Bahasa Indonesia belum tersedia di browser ini."
              );
            } else {
              toastError(
                "Suara bawaan browser gagal memutar balasan Nata. Coba lagi ya."
              );
            }
          };

          resetSafetyTimer();
          clearSpeechProgressTimer();
          try {
            synth.speak(utterance);
          } catch (err) {
            failSpeech(
              "Suara bawaan browser gagal memutar balasan Nata. Coba lagi ya.",
              err
            );
            return;
          }
          setSpeechStatus("playing");

          // Fallback progres jika browser tidak mengirim event boundary.
          speechProgressTimerRef.current = window.setInterval(() => {
            if (speechRequestIdRef.current !== requestId) {
              clearSpeechProgressTimer();
              return;
            }
            if (boundarySeen) return;
            const elapsed = Date.now() - chunkStartedAt;
            const ratio = Math.min(0.99, elapsed / estimatedDurationMs);
            setSpeechProgress(
              Math.min(1, (chunkStart + ratio * chunk.length) / totalChars)
            );
          }, 120);
        };

        startChunk();
      } catch (err) {
        failSpeech(
          "Suara bawaan browser gagal memutar balasan Nata. Coba lagi ya.",
          err
        );
      }
    },
    [clearSpeechProgressTimer, clearSpeechSafetyTimer, stopSpeech]
  );

  return {
    speechStatus,
    speechProgress,
    activeSpeechText,
    speakText,
    stopSpeech,
  };
}
