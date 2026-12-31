const MAX_SPEECH_TEXT_LENGTH = 800;
const DEFAULT_SPEECH_RATE = 1;

const INDONESIAN_NUMBERS = [
  "",
  "satu",
  "dua",
  "tiga",
  "empat",
  "lima",
  "enam",
  "tujuh",
  "delapan",
  "sembilan",
];

function numberToIndonesianWords(value: number): string {
  const n = Math.floor(value);
  if (!Number.isFinite(n) || n < 0) return "";
  if (n === 0) return "nol";
  if (n < 10) return INDONESIAN_NUMBERS[n];
  if (n === 10) return "sepuluh";
  if (n === 11) return "sebelas";
  if (n < 20) return `${numberToIndonesianWords(n - 10)} belas`;
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const rest = n % 10;
    return `${numberToIndonesianWords(tens)} puluh${
      rest ? ` ${numberToIndonesianWords(rest)}` : ""
    }`;
  }
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rest = n % 100;
    const prefix =
      hundreds === 1 ? "seratus" : `${numberToIndonesianWords(hundreds)} ratus`;
    return `${prefix}${rest ? ` ${numberToIndonesianWords(rest)}` : ""}`;
  }
  if (n < 1_000_000) {
    const thousands = Math.floor(n / 1000);
    const rest = n % 1000;
    const prefix =
      thousands === 1
        ? "seribu"
        : `${numberToIndonesianWords(thousands)} ribu`;
    return `${prefix}${rest ? ` ${numberToIndonesianWords(rest)}` : ""}`;
  }
  if (n < 1_000_000_000) {
    const millions = Math.floor(n / 1_000_000);
    const rest = n % 1_000_000;
    return `${numberToIndonesianWords(millions)} juta${
      rest ? ` ${numberToIndonesianWords(rest)}` : ""
    }`;
  }
  if (n < 1_000_000_000_000) {
    const billions = Math.floor(n / 1_000_000_000);
    const rest = n % 1_000_000_000;
    return `${numberToIndonesianWords(billions)} miliar${
      rest ? ` ${numberToIndonesianWords(rest)}` : ""
    }`;
  }
  return String(n);
}

function replaceRupiahWithWords(text: string): string {
  return text.replace(/Rp\.?\s*([\d.]+)(?:,-)?/gi, (match, digits: string) => {
    const cleanDigits = digits.replace(/\./g, "");
    if (!cleanDigits || cleanDigits.length > 12) return match;
    const amount = Number(cleanDigits);
    if (!Number.isFinite(amount)) return match;
    return `${numberToIndonesianWords(amount)} rupiah`;
  });
}

function truncateSpeechText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  const lastPunctuation = Math.max(
    cut.lastIndexOf("."),
    cut.lastIndexOf("!"),
    cut.lastIndexOf("?")
  );
  if (lastPunctuation >= Math.floor(maxLength * 0.5)) {
    return cut.slice(0, lastPunctuation + 1).trim();
  }
  return `${cut.trim()}...`;
}

/**
 * Membersihkan balasan Nata agar enak dibacakan TTS:
 * buang markdown/emoji/URL, ubah nominal rupiah menjadi kata, dan batasi panjang.
 */
export function buildSpeechText(rawText: string): string {
  let text = rawText ?? "";
  text = text.replace(/```[\s\S]*?```/g, " ");
  text = text.replace(/`([^`]*)`/g, "$1");
  text = text.replace(/!\[[^\]]*]\([^)]*\)/g, " ");
  text = text.replace(/\[([^\]]+)]\([^)]*\)/g, "$1");
  text = text.replace(/https?:\/\/\S+/gi, " ");
  // "&" adalah karakter khusus XML/SSML; bersihkan juga untuk suara browser.
  text = text.replace(/&(?:amp|nbsp);/gi, " ");
  text = text.replace(/&/g, " dan ");
  text = text.replace(/^\s{0,3}#{1,6}\s+/gm, "");
  text = text.replace(/^\s*[-*+•]\s+/gm, "");
  text = replaceRupiahWithWords(text);
  text = text.replace(/[*_~#>|]+/g, " ");
  text = text.replace(
    /[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu,
    " "
  );
  text = text.replace(/\r?\n+/g, ". ");
  text = text.replace(/\.{2,}/g, ".");
  text = text.replace(/\s+/g, " ");
  text = text.replace(/\s+([,.!?])/g, "$1");
  text = text.trim();
  return truncateSpeechText(text, MAX_SPEECH_TEXT_LENGTH);
}

/**
 * Memecah teks menjadi potongan pendek per kalimat agar suara browser tidak
 * terpotong/berhenti sendiri pada utterance panjang (terutama Chrome).
 */
export function splitSpeechText(text: string, maxLength = 180): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const sentences = trimmed.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [trimmed];
  const chunks: string[] = [];
  let current = "";

  const pushCurrent = () => {
    if (current.trim()) chunks.push(current.trim());
    current = "";
  };

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    if (sentence.length > maxLength) {
      pushCurrent();
      const words = sentence.split(/\s+/);
      let part = "";
      for (const word of words) {
        if (!part) {
          part = word;
        } else if (part.length + 1 + word.length <= maxLength) {
          part = `${part} ${word}`;
        } else {
          chunks.push(part);
          part = word;
        }
      }
      if (part) current = part;
      continue;
    }
    if (!current) {
      current = sentence;
    } else if (current.length + 1 + sentence.length <= maxLength) {
      current = `${current} ${sentence}`;
    } else {
      pushCurrent();
      current = sentence;
    }
  }
  pushCurrent();
  return chunks.length > 0 ? chunks : [trimmed];
}

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined" &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

export function getSpeechSynthesisRate(): number {
  const raw = process.env.NEXT_PUBLIC_TTS_RATE?.trim();
  if (!raw) return DEFAULT_SPEECH_RATE;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0.5 || parsed > 2) {
    return DEFAULT_SPEECH_RATE;
  }
  return parsed;
}

export function waitForSpeechVoices(
  timeoutMs = 800
): Promise<SpeechSynthesisVoice[]> {
  if (!isSpeechSynthesisSupported()) return Promise.resolve([]);
  const synth = window.speechSynthesis;
  const existing = synth.getVoices();
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.("voiceschanged", onVoicesChanged);
      clearTimeout(timer);
      resolve(synth.getVoices());
    };
    const onVoicesChanged = () => {
      if (synth.getVoices().length > 0) finish();
    };
    const timer = setTimeout(finish, timeoutMs);
    synth.addEventListener?.("voiceschanged", onVoicesChanged);
    // Trigger pemuatan daftar voice di beberapa browser.
    synth.getVoices();
  });
}

function normalizeLang(lang: string | undefined): string {
  return (lang || "").toLowerCase().replace(/_/g, "-");
}

/**
 * Memilih voice Bahasa Indonesia yang tersedia di perangkat user.
 * Prioritas: voice yang namanya cocok dengan NEXT_PUBLIC_TTS_VOICE (jika diisi),
 * lalu voice Indonesia yang dikenal (Damayanti/Gadis/Andika/Google Bahasa
 * Indonesia), lalu voice lokal, lalu voice Indonesia apa pun.
 */
export function pickIndonesianVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const preferredName = process.env.NEXT_PUBLIC_TTS_VOICE?.trim().toLowerCase();
  if (preferredName) {
    const preferred = voices.find((v) =>
      (v.name || "").toLowerCase().includes(preferredName)
    );
    if (preferred) return preferred;
  }

  const indonesian = voices.filter((v) =>
    normalizeLang(v.lang).startsWith("id")
  );
  if (indonesian.length === 0) return null;

  const known = indonesian.find((v) =>
    /damayanti|gadis|andika|google bahasa indonesia|indonesian|indonesia/i.test(
      v.name || ""
    )
  );
  if (known) return known;

  const local = indonesian.find((v) => v.localService);
  return local ?? indonesian[0] ?? null;
}
