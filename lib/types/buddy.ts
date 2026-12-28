export type BuddyMoodId =
  | "idle"
  | "happy"
  | "balanced"
  | "worried"
  | "alert"
  | "sleepy";

export type BuddyReactionId =
  | "income"
  | "expense"
  | "transfer"
  | "tickle"
  | "confused"
  | "annoyed"
  | "angry"
  | null;

export type BuddyIdleMicroId =
  | "blink"
  | "wink"
  | "hop"
  | "tilt"
  | "peek"
  | "wave"
  | "dance"
  | "squish"
  | "yawn"
  | "sigh"
  | "sparkle-eyes"
  | null;

export type BuddyBodyColorId = "cream" | "mint" | "sky" | "peach" | "lavender";
export type BuddyAccentColorId =
  | "emerald"
  | "navy"
  | "coral"
  | "rose"
  | "lilac"
  | "amber"
  | "charcoal";
export type BuddyHairId =
  | "none"
  | "tuft"
  | "bangs"
  | "fluffy"
  | "afro"
  | "sprout"
  | "pigtails"
  | "ponytail"
  | "bun"
  | "bob";
export type BuddyOutfitId =
  | "none"
  | "hoodie"
  | "scarf"
  | "sweater"
  | "vest"
  | "dress"
  | "cardigan";
export type BuddyHatId =
  | "none"
  | "beanie"
  | "cap"
  | "bucket"
  | "crown"
  | "bow"
  | "flower";

export type BuddyConfig = {
  name: string;
  bodyColor: BuddyBodyColorId;
  accentColor: BuddyAccentColorId;
  hair: BuddyHairId;
  outfit: BuddyOutfitId;
  hat: BuddyHatId;
  lashes: boolean;
};

export const DEFAULT_BUDDY_CONFIG: BuddyConfig = {
  name: "Nata",
  bodyColor: "cream",
  accentColor: "emerald",
  hair: "tuft",
  outfit: "hoodie",
  hat: "none",
  lashes: false,
};

export const BUDDY_BODY_COLORS: Array<{
  id: BuddyBodyColorId;
  label: string;
  light: string;
  mid: string;
  dark: string;
  rim: string;
  cheek: string;
}> = [
  { id: "cream", label: "Cream", light: "#fff7ec", mid: "#f0dcc2", dark: "#cfb293", rim: "#ffe7c7", cheek: "#f79c92" },
  { id: "mint", label: "Mint", light: "#e5fbf2", mid: "#9ce0c4", dark: "#5ea88a", rim: "#c8f8e3", cheek: "#f6999f" },
  { id: "sky", label: "Sky", light: "#e8f6ff", mid: "#a3d6f5", dark: "#5e9bc4", rim: "#ccecff", cheek: "#f79fb4" },
  { id: "peach", label: "Peach", light: "#fff0ea", mid: "#f7bda6", dark: "#cf8870", rim: "#ffd8c7", cheek: "#f27d82" },
  { id: "lavender", label: "Lavender", light: "#f4efff", mid: "#cbb8f5", dark: "#8f79c7", rim: "#e4d8ff", cheek: "#f49ec3" },
];

export const BUDDY_ACCENT_COLORS: Array<{
  id: BuddyAccentColorId;
  label: string;
  main: string;
  light: string;
  dark: string;
  hair: string;
  hairLight: string;
}> = [
  { id: "emerald", label: "Emerald", main: "#10b981", light: "#6ee7b7", dark: "#067552", hair: "#3d2e28", hairLight: "#695147" },
  { id: "navy", label: "Navy", main: "#3b82f6", light: "#93c5fd", dark: "#1d4ed8", hair: "#263142", hairLight: "#495d7a" },
  { id: "coral", label: "Coral", main: "#f97352", light: "#fdba9a", dark: "#bd462b", hair: "#6b372c", hairLight: "#9a5748" },
  { id: "rose", label: "Rose", main: "#ec4899", light: "#f9a8d4", dark: "#be185d", hair: "#5a2b3d", hairLight: "#8a4b63" },
  { id: "lilac", label: "Lilac", main: "#a855f7", light: "#d8b4fe", dark: "#7e22ce", hair: "#3f2e56", hairLight: "#6b508f" },
  { id: "amber", label: "Gold", main: "#f59e0b", light: "#fde68a", dark: "#b45309", hair: "#5c4328", hairLight: "#8a6842" },
  { id: "charcoal", label: "Slate", main: "#475569", light: "#94a3b8", dark: "#1e293b", hair: "#1f2428", hairLight: "#424a52" },
];

export const BUDDY_HAIRS: Array<{ id: BuddyHairId; label: string }> = [
  { id: "none", label: "Polos" },
  { id: "tuft", label: "Jambul" },
  { id: "bangs", label: "Poni" },
  { id: "fluffy", label: "Fluffy" },
  { id: "afro", label: "Afro" },
  { id: "sprout", label: "Tunas" },
  { id: "pigtails", label: "Kuncir" },
  { id: "ponytail", label: "Ponytail" },
  { id: "bun", label: "Cepol" },
  { id: "bob", label: "Bob" },
];

export const BUDDY_OUTFITS: Array<{ id: BuddyOutfitId; label: string }> = [
  { id: "none", label: "Polos" },
  { id: "hoodie", label: "Hoodie" },
  { id: "scarf", label: "Syal" },
  { id: "sweater", label: "Sweater" },
  { id: "vest", label: "Vest" },
  { id: "dress", label: "Gaun" },
  { id: "cardigan", label: "Cardigan" },
];

export const BUDDY_HATS: Array<{ id: BuddyHatId; label: string }> = [
  { id: "none", label: "Polos" },
  { id: "beanie", label: "Beanie" },
  { id: "cap", label: "Cap" },
  { id: "bucket", label: "Bucket" },
  { id: "crown", label: "Mahkota" },
  { id: "bow", label: "Pita" },
  { id: "flower", label: "Bunga" },
];

export const BUDDY_MOOD_META: Record<
  BuddyMoodId,
  {
    label: string;
    tag: string;
    color: string;
    glow: string;
    anim: string;
    defaultMessage: string;
  }
> = {
  idle: {
    label: "Idle",
    tag: "Belum Ada Data",
    color: "#6b9080",
    glow: "rgba(107, 144, 128, 0.3)",
    anim: "nata-anim-float",
    defaultMessage: "Halo! Belum ada transaksi bulan ini, yuk catat pertamamu.",
  },
  happy: {
    label: "Hemat",
    tag: "Keuangan Sehat",
    color: "#10b981",
    glow: "rgba(16, 185, 129, 0.38)",
    anim: "nata-anim-happy",
    defaultMessage: "Mantap! Pengeluaranmu masih aman banget bulan ini.",
  },
  balanced: {
    label: "Seimbang",
    tag: "Arus Kas Stabil",
    color: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.34)",
    anim: "nata-anim-balanced",
    defaultMessage: "Sip, arus kas bulan ini masih cukup seimbang. Pertahankan ya!",
  },
  worried: {
    label: "Waspada",
    tag: "Perlu Diperhatikan",
    color: "#e6a84c",
    glow: "rgba(230, 168, 76, 0.28)",
    anim: "nata-anim-gentle-tilt",
    defaultMessage: "Pengeluaran sudah mendekati pemasukan. Yuk kita atur pelan-pelan!",
  },
  alert: {
    label: "Over Budget",
    tag: "Yuk Evaluasi",
    color: "#e5837a",
    glow: "rgba(229, 131, 122, 0.28)",
    anim: "nata-anim-gentle-sigh",
    defaultMessage: "Tenang, nggak apa-apa. Kita evaluasi bareng pengeluaran bulan ini ya!",
  },
  sleepy: {
    label: "Tidur",
    tag: "Mode Malam",
    color: "#818cf8",
    glow: "rgba(129, 140, 248, 0.32)",
    anim: "nata-anim-sleepy",
    defaultMessage: "zZz... Nata lagi istirahat malam. Klik untuk bangunin ya!",
  },
};

export const BUDDY_MOOD_MICRO_POOLS: Record<BuddyMoodId, BuddyIdleMicroId[]> = {
  idle: ["wave", "yawn", "blink", "wink", "tilt", "peek", "squish"],
  happy: ["dance", "sparkle-eyes", "hop", "wave", "squish"],
  balanced: ["wink", "blink", "sparkle-eyes", "tilt", "peek", "wave", "squish"],
  worried: ["sigh", "peek", "blink", "tilt"],
  alert: ["sigh", "squish", "tilt"],
  sleepy: [],
};

export const BUDDY_MESSAGE_POOLS: Record<BuddyMoodId, string[]> = {
  idle: [
    "Halo! Belum ada transaksi bulan ini, yuk catat pertamamu.",
    "Catatan masih kosong nih. Mulai dari pengeluaran kopi atau makan hari ini?",
    "Setiap langkah kecil berarti — yuk mulai catat arus kasmu!",
    "Siap bantu pantau uangmu bulan ini. Tambah transaksi yuk!",
    "Jangan lupa catat pemasukan & pengeluaran supaya laporanmu rapi ya.",
  ],
  happy: [
    "Mantap! Pengeluaranmu masih aman banget bulan ini.",
    "Keren! Tabunganmu punya ruang lega bulan ini. Pertahankan ya!",
    "Arus kas sehat banget — Nata ikut senang lihatnya!",
    "Disiplin banget nih! Sisa pemasukanmu masih banyak.",
    "Keuangan terkelola rapi! Cocok banget buat sisihkan ke tabungan.",
  ],
  balanced: [
    "Sip, arus kas bulan ini cukup seimbang. Tetap pantau ya!",
    "Masih di jalur aman! Cek kategori terbesar biar makin hemat.",
    "Seimbang dan terkendali. Lanjutkan kebiasaan baik ini!",
    "Lumayan stabil nih bulan ini — sisihkan sedikit buat dana darurat yuk.",
    "Pengeluaran & pemasukan masih selaras. Bagus banget!",
  ],
  worried: [
    "Pengeluaran sudah cukup dekat dengan pemasukan. Yuk kita jaga bareng!",
    "Boleh mulai lebih selektif sisa bulan ini — kamu pasti bisa!",
    "Masih aman untuk disesuaikan. Cek kategori terbesar dulu yuk.",
    "Pelan-pelan saja, fokus ke kebutuhan utama dulu ya.",
    "Nata temani pantau supaya tetap terkendali sampai akhir bulan.",
  ],
  alert: [
    "Tenang, belum terlambat buat mengatur ulang. Kita evaluasi bareng ya!",
    "Bulan ini agak tinggi pengeluarannya, tapi kamu selalu bisa mulai hemat hari ini.",
    "Yuk cek laporan sebentar supaya tahu pos mana yang paling besar.",
    "Nggak perlu stres — langkah kecil buat menahan belanja sudah sangat membantu!",
    "Nata di sini buat menemani, bukan menghakimi. Kita perbaiki pelan-pelan ya.",
  ],
  sleepy: [
    "zZz... Nata lagi istirahat malam. Klik untuk bangunin ya!",
    "Selamat malam! Jangan lupa istirahat, catatanmu aman di sini.",
    "zZz... Besok kita lanjut pantau keuangan lagi ya.",
  ],
};

export function pickRandomMessage(
  mood: BuddyMoodId,
  previous?: string
): string {
  const pool = BUDDY_MESSAGE_POOLS[mood] ?? BUDDY_MESSAGE_POOLS.idle;
  const candidates = previous
    ? pool.filter((m) => m !== previous)
    : pool;
  const list = candidates.length > 0 ? candidates : pool;
  return list[Math.floor(Math.random() * list.length)] ?? pool[0];
}

export function parseBuddyConfig(raw?: string | null): BuddyConfig {
  if (!raw || !raw.trim()) return { ...DEFAULT_BUDDY_CONFIG };
  try {
    const parsed = JSON.parse(raw) as Partial<BuddyConfig>;
    return {
      name:
        typeof parsed.name === "string" && parsed.name.trim()
          ? parsed.name.trim().slice(0, 12)
          : DEFAULT_BUDDY_CONFIG.name,
      bodyColor: BUDDY_BODY_COLORS.some((c) => c.id === parsed.bodyColor)
        ? (parsed.bodyColor as BuddyBodyColorId)
        : DEFAULT_BUDDY_CONFIG.bodyColor,
      accentColor: BUDDY_ACCENT_COLORS.some((c) => c.id === parsed.accentColor)
        ? (parsed.accentColor as BuddyAccentColorId)
        : DEFAULT_BUDDY_CONFIG.accentColor,
      hair: BUDDY_HAIRS.some((h) => h.id === parsed.hair)
        ? (parsed.hair as BuddyHairId)
        : DEFAULT_BUDDY_CONFIG.hair,
      outfit: BUDDY_OUTFITS.some((o) => o.id === parsed.outfit)
        ? (parsed.outfit as BuddyOutfitId)
        : DEFAULT_BUDDY_CONFIG.outfit,
      hat: BUDDY_HATS.some((h) => h.id === parsed.hat)
        ? (parsed.hat as BuddyHatId)
        : DEFAULT_BUDDY_CONFIG.hat,
      lashes: Boolean(parsed.lashes),
    };
  } catch {
    return { ...DEFAULT_BUDDY_CONFIG };
  }
}

export function computeBuddyMood(params: {
  totalIncome: number;
  totalExpense: number;
  transactionCount: number;
  accountCount?: number;
  totalBalance?: number;
  topCategoryName?: string;
}): { mood: BuddyMoodId; message: string; tag: string } {
  const {
    totalIncome,
    totalExpense,
    transactionCount,
    accountCount,
    totalBalance = 0,
    topCategoryName,
  } = params;

  if (accountCount === 0 && transactionCount === 0) {
    return {
      mood: "idle",
      tag: BUDDY_MOOD_META.idle.tag,
      message: "Belum ada rekening nih. Yuk tambah rekening pertamamu dulu!",
    };
  }

  if (transactionCount === 0 || (totalIncome === 0 && totalExpense === 0)) {
    return {
      mood: "idle",
      tag: BUDDY_MOOD_META.idle.tag,
      message: "Belum ada transaksi bulan ini. Yuk mulai catat keuanganmu!",
    };
  }

  const catNote = topCategoryName
    ? ` Pengeluaran paling besar di ${topCategoryName}.`
    : "";

  const ratio =
    totalIncome > 0 ? Math.round((totalExpense / totalIncome) * 100) : Infinity;

  // When income is missing or tiny compared to expense (e.g. start of period before salary),
  // factor in account balance so Nata doesn't falsely panic with extreme percentages like 7543%.
  if (totalIncome <= 0 || ratio > 200) {
    if (totalBalance >= totalExpense * 2 && totalBalance > 0) {
      return {
        mood: "balanced",
        tag: BUDDY_MOOD_META.balanced.tag,
        message: `Pemasukan periode ini belum banyak tercatat, tapi saldo rekeningmu masih aman kok.${catNote}`,
      };
    }
    if (totalBalance > totalExpense) {
      return {
        mood: "worried",
        tag: BUDDY_MOOD_META.worried.tag,
        message: `Pemasukan periode ini masih kecil dibanding pengeluaran, tapi saldo masih cukup.${catNote} Yuk tetap dijaga ya!`,
      };
    }
    return {
      mood: "alert",
      tag: BUDDY_MOOD_META.alert.tag,
      message: `Pengeluaran melebihi pemasukan dan saldo mulai menipis.${catNote} Tenang, kita evaluasi bareng ya!`,
    };
  }

  if (ratio < 50) {
    return {
      mood: "happy",
      tag: BUDDY_MOOD_META.happy.tag,
      message: `Mantap! Pengeluaran masih aman di ${ratio}% dari pemasukan bulan ini.`,
    };
  }

  if (ratio < 80) {
    return {
      mood: "balanced",
      tag: BUDDY_MOOD_META.balanced.tag,
      message: `Cukup seimbang di ${ratio}% dari pemasukan. Pertahankan ritmenya ya!`,
    };
  }

  if (ratio <= 100) {
    return {
      mood: "worried",
      tag: BUDDY_MOOD_META.worried.tag,
      message: `Pengeluaran di ${ratio}% pemasukan.${catNote} Yuk kita jaga pelan-pelan!`,
    };
  }

  return {
    mood: "alert",
    tag: BUDDY_MOOD_META.alert.tag,
    message: `Pengeluaran ${ratio}% dari pemasukan.${catNote} Tenang, kita evaluasi bareng ya!`,
  };
}
