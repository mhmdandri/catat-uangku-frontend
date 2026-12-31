export const MAX_SPEECH_RECORDING_MS = 15_000;
export const MAX_CALL_RECORDING_MS = 60_000;

const DEFAULT_LANGUAGE = "id-ID";

type SpeechRecognitionAlternative = {
  transcript: string;
  confidence?: number;
};

type SpeechRecognitionResult = {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternative;
};

type SpeechRecognitionResultList = {
  readonly length: number;
  [index: number]: SpeechRecognitionResult;
};

type SpeechRecognitionEventLike = {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
};

type SpeechRecognitionErrorEventLike = {
  readonly error: string;
  readonly message?: string;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export type SpeechRecognitionCallbacks = {
  /** Teks sementara yang sedang dikenali (belum final). */
  onInterim?: (interimText: string) => void;
  /** Teks final yang siap dimasukkan ke kolom input. */
  onFinal?: (text: string) => void;
  /** Error yang perlu ditampilkan ke user (kode + pesan ramah). */
  onError?: (code: string, message: string) => void;
  /** Sesi selesai, baik sukses, error, maupun dibatalkan. */
  onEnd?: () => void;
};

export type SpeechRecognitionSession = {
  start: () => void;
  stop: () => void;
  abort: () => void;
};

export type SpeechRecognitionOptions = {
  /** Biarkan sesi tetap mendengarkan sampai stop() dipanggil (untuk push-to-talk). */
  continuous?: boolean;
};

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const speechWindow = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return (
    speechWindow.SpeechRecognition ??
    speechWindow.webkitSpeechRecognition ??
    null
  );
}

export function isSpeechToTextSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

/**
 * Web Speech API hanya boleh dipakai di secure context: HTTPS atau localhost.
 * Membuka lewat http://<IP-LAN>:3000 membuat browser menolak mikrofon tanpa
 * menampilkan popup izin sama sekali (error "not-allowed").
 */
export function isSpeechToTextSecureContext(): boolean {
  return typeof window !== "undefined" && window.isSecureContext === true;
}

export function getSpeechLanguage(): string {
  return process.env.NEXT_PUBLIC_STT_LANGUAGE?.trim() || DEFAULT_LANGUAGE;
}

export function getSpeechErrorMessage(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Izin mikrofon ditolak atau layanan pengenalan suara diblokir. Aktifkan izin mikrofon di browser lalu coba lagi ya.";
    case "audio-capture":
      return "Mikrofon tidak ditemukan atau sedang dipakai aplikasi lain.";
    case "no-speech":
      return "Suara tidak terdengar. Coba bicara lebih dekat ke mikrofon ya.";
    case "network":
      return "Layanan pengenalan suara browser sedang tidak bisa diakses. Periksa koneksi internet atau ketik pesanmu manual ya.";
    case "language-not-supported":
      return "Bahasa yang dipilih belum didukung pengenalan suara browser ini. Silakan ketik pesanmu ya.";
    default:
      return "Gagal mengenali suara. Coba lagi atau ketik pesanmu manual ya.";
  }
}

/**
 * Membuat sesi Web Speech API (SpeechRecognition / webkitSpeechRecognition).
 *
 * Catatan: pada Chrome/Edge audio diproses oleh layanan pengenalan suara
 * browser (Google), bukan oleh server Natakas. Tidak ada model yang diunduh.
 */
export function createSpeechRecognitionSession(
  callbacks: SpeechRecognitionCallbacks,
  options: SpeechRecognitionOptions = {}
): SpeechRecognitionSession | null {
  const SpeechRecognition = getSpeechRecognitionConstructor();
  if (!SpeechRecognition) return null;

  const recognition = new SpeechRecognition();
  recognition.lang = getSpeechLanguage();
  recognition.continuous = options.continuous === true;
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;

  let finalText = "";
  let interimText = "";
  let hadError = false;
  let aborted = false;
  let ended = false;

  const clean = (text: string) => text.replace(/\s+/g, " ").trim();

  recognition.onresult = (event) => {
    if (aborted || ended) return;
    let nextInterim = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const transcript = clean(result?.[0]?.transcript ?? "");
      if (!transcript) continue;
      if (result.isFinal) {
        finalText = clean(`${finalText} ${transcript}`);
      } else {
        nextInterim = clean(`${nextInterim} ${transcript}`);
      }
    }
    interimText = nextInterim;
    callbacks.onInterim?.(interimText);
  };

  recognition.onerror = (event) => {
    if (aborted || ended) return;
    // "aborted" biasanya muncul saat sesi dibatalkan; jangan tampilkan error.
    if (event.error === "aborted") return;
    // Kalau sudah ada teks (final maupun sementara), error lanjutan tidak
    // perlu mengganggu; teks tetap akan dimasukkan ke kolom input.
    if (finalText || interimText) return;
    hadError = true;
    callbacks.onError?.(event.error, getSpeechErrorMessage(event.error));
  };

  recognition.onend = () => {
    if (ended) return;
    ended = true;
    if (!aborted) {
      // Utamakan hasil final. Jika browser berhenti saat hasil masih berupa
      // interim (mis. user menekan stop lebih cepat), pakai interim terakhir
      // supaya suara yang sudah tertangkap tidak hilang.
      const text = finalText || interimText;
      if (text) {
        callbacks.onFinal?.(text);
      } else if (!hadError) {
        callbacks.onError?.("no-speech", getSpeechErrorMessage("no-speech"));
      }
    }
    callbacks.onEnd?.();
  };

  // start() dipanggil terpisah oleh pemanggil setelah referensi sesi
  // tersimpan, supaya event awal tidak terlewat. start() bisa melempar error
  // (mis. izin/webview tidak didukung); pemanggil yang menangani pesannya.
  return {
    start() {
      if (ended) return;
      recognition.start();
    },
    stop() {
      if (ended) return;
      try {
        recognition.stop();
      } catch {
        // Abaikan: sesi mungkin sudah berhenti lebih dulu.
      }
    },
    abort() {
      if (ended) return;
      aborted = true;
      try {
        recognition.abort();
      } catch {
        // Abaikan: sesi mungkin sudah berhenti lebih dulu.
      }
    },
  };
}
