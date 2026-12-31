"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, Save, Shuffle } from "lucide-react";
import { NataBuddyAvatar } from "@/components/buddy/NataBuddyAvatar";
import { Button } from "@/components/ui/button";
import {
  BUDDY_ACCENT_COLORS,
  BUDDY_BODY_COLORS,
  BUDDY_HATS,
  BUDDY_HAIRS,
  BUDDY_MOOD_META,
  BUDDY_OUTFITS,
  DEFAULT_BUDDY_CONFIG,
  type BuddyConfig,
  type BuddyMoodId,
  type BuddyReactionId,
} from "@/lib/types/buddy";
import { put } from "@/lib/axios";
import { toastError, toastSuccess } from "@/lib/toast";
import { useBuddyStore } from "@/store/useBuddyStore";
import { useUser } from "@/components/providers/UserProvider";
import type { Profile } from "@/lib/types/profile";

type StepperItem = {
  id: string | boolean;
  label: string;
  light?: string;
  mid?: string;
  dark?: string;
  main?: string;
};

type StepperDef = {
  key: keyof Omit<BuddyConfig, "name">;
  category: string;
  items: StepperItem[];
  type: "icon" | "bodySwatch" | "accentSwatch";
};

const STEPPERS: StepperDef[] = [
  { key: "hat", category: "Topi / Hiasan", items: BUDDY_HATS, type: "icon" },
  { key: "hair", category: "Rambut", items: BUDDY_HAIRS, type: "icon" },
  { key: "outfit", category: "Baju / Outfit", items: BUDDY_OUTFITS, type: "icon" },
  {
    key: "bodyColor",
    category: "Warna Badan",
    items: BUDDY_BODY_COLORS,
    type: "bodySwatch",
  },
  {
    key: "accentColor",
    category: "Warna Aksesori",
    items: BUDDY_ACCENT_COLORS,
    type: "accentSwatch",
  },
  {
    key: "lashes",
    category: "Bulu Mata",
    items: [
      { id: false, label: "Mati" },
      { id: true, label: "Nyala" },
    ],
    type: "icon",
  },
];

const MOOD_LIST: BuddyMoodId[] = [
  "idle",
  "happy",
  "balanced",
  "worried",
  "alert",
  "sleepy",
];

function renderSlotIcon(
  stepper: StepperDef,
  item: StepperItem,
  accentColorId: BuddyConfig["accentColor"]
) {
  const ac =
    BUDDY_ACCENT_COLORS.find((c) => c.id === accentColorId) ??
    BUDDY_ACCENT_COLORS[0];

  if (stepper.type === "bodySwatch") {
    return (
      <span
        className="h-6 w-6 rounded-full"
        style={{
          background: `radial-gradient(circle at 35% 30%, ${item.light}, ${item.mid} 60%, ${item.dark})`,
          boxShadow:
            "inset 0 -3px 6px rgba(0,0,0,0.24), inset 0 3px 5px rgba(255,255,255,0.55)",
        }}
      />
    );
  }
  if (stepper.type === "accentSwatch") {
    return (
      <span
        className="h-6 w-6 rounded-full"
        style={{
          background: `radial-gradient(circle at 35% 30%, ${item.light}, ${item.main} 60%, ${item.dark})`,
          boxShadow:
            "inset 0 -3px 6px rgba(0,0,0,0.24), inset 0 3px 5px rgba(255,255,255,0.55)",
        }}
      />
    );
  }
  if (item.id === "none" || item.id === false) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="h-6 w-6 opacity-40"
      >
        <circle cx="12" cy="12" r="8" />
        <path d="M8 16l8-8" />
      </svg>
    );
  }

  const id = String(item.id);
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" xmlns="http://www.w3.org/2000/svg">
      {id === "beanie" && (
        <>
          <path d="M5 14a7 7 0 0 1 14 0" fill={ac.main} />
          <rect x="4" y="13" width="16" height="4" rx="2" fill={ac.dark} />
          <circle cx="12" cy="5.5" r="2" fill={ac.light} />
        </>
      )}
      {id === "cap" && (
        <>
          <path d="M5 15a7 7 0 0 1 13-2" fill={ac.main} />
          <path d="M4 14h16a1.5 1.5 0 0 1 0 3H5a1 1 0 0 1-1-3Z" fill={ac.dark} />
        </>
      )}
      {id === "bucket" && (
        <>
          <path d="M7 13l1.5-6h7L17 13Z" fill={ac.main} />
          <ellipse cx="12" cy="14" rx="9" ry="3" fill={ac.dark} />
        </>
      )}
      {id === "crown" && (
        <path d="M4 17l1-9 4.5 4L12 6l2.5 6L19 8l1 9Z" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" strokeLinejoin="round" />
      )}
      {id === "bow" && (
        <>
          <path d="M12 12c-3-4-7-4-7 0s4 4 7 0Zm0 0c3-4 7-4 7 0s-4 4-7 0Z" fill={ac.main} />
          <circle cx="12" cy="12" r="2.2" fill={ac.dark} />
        </>
      )}
      {id === "flower" && (
        <>
          <circle cx="12" cy="7.5" r="3" fill={ac.light} />
          <circle cx="16.2" cy="10.6" r="3" fill={ac.light} />
          <circle cx="14.6" cy="15.5" r="3" fill={ac.light} />
          <circle cx="9.4" cy="15.5" r="3" fill={ac.light} />
          <circle cx="7.8" cy="10.6" r="3" fill={ac.light} />
          <circle cx="12" cy="12" r="3" fill="#fbbf24" />
        </>
      )}
      {id === "tuft" && (
        <path d="M9 17c-2-5 1-10 3-5 2-6 6-3 3 5Z" fill={ac.hair} />
      )}
      {id === "bangs" && (
        <path d="M4 16c0-6 3.5-10 8-10s8 4 8 10c-2-2-4-2-5.5 0-1.5-2-3.5-2-5 0-1.5-2-3.5-2-5.5 0Z" fill={ac.hair} />
      )}
      {id === "fluffy" && (
        <>
          <circle cx="8" cy="13" r="4" fill={ac.hair} />
          <circle cx="12" cy="10" r="4.5" fill={ac.hair} />
          <circle cx="16" cy="13" r="4" fill={ac.hair} />
        </>
      )}
      {id === "afro" && (
        <>
          <circle cx="7.5" cy="13" r="4.5" fill={ac.hair} />
          <circle cx="16.5" cy="13" r="4.5" fill={ac.hair} />
          <circle cx="10" cy="8.5" r="4.5" fill={ac.hair} />
          <circle cx="14" cy="8.5" r="4.5" fill={ac.hair} />
          <circle cx="12" cy="12" r="5" fill={ac.hair} />
        </>
      )}
      {id === "sprout" && (
        <>
          <path d="M12 18v-7" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 11C8 10 6 6 9 5s4 3 3 6Z" fill="#34d399" />
          <path d="M12 10c4-1 6-5 3-6s-4 3-3 6Z" fill="#10b981" />
        </>
      )}
      {id === "pigtails" && (
        <>
          <circle cx="6.5" cy="13" r="3.5" fill={ac.hair} />
          <circle cx="17.5" cy="13" r="3.5" fill={ac.hair} />
          <path d="M7.5 11a4.5 4.5 0 0 1 9 0Z" fill={ac.hair} />
          <circle cx="7.5" cy="10.5" r="1.4" fill={ac.main} />
          <circle cx="16.5" cy="10.5" r="1.4" fill={ac.main} />
        </>
      )}
      {id === "ponytail" && (
        <>
          <path d="M5 17a6.5 6.5 0 0 1 11-4.5c2.5-.5 4 2 3.5 5.5-1 .5-2-.5-2-2a5 5 0 0 0-3-3.5v4.5Z" fill={ac.hair} />
          <circle cx="15.5" cy="9.5" r="1.6" fill={ac.main} />
        </>
      )}
      {id === "bun" && (
        <>
          <circle cx="12" cy="7.5" r="3.5" fill={ac.hair} />
          <path d="M5 17a7 7 0 0 1 14 0Z" fill={ac.hair} />
          <path d="M9 10.5q3 1.5 6 0" stroke={ac.main} strokeWidth="2" fill="none" strokeLinecap="round" />
        </>
      )}
      {id === "bob" && (
        <path d="M5 18v-6a7 7 0 0 1 14 0v6h-2v-3a5 5 0 0 0-10 0v3Z" fill={ac.hair} />
      )}
      {id === "hoodie" && (
        <>
          <path d="M5 19v-8a7 7 0 0 1 14 0v8Z" fill={ac.main} />
          <path d="M10 10v6M14 10v6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {id === "scarf" && (
        <>
          <rect x="4" y="9" width="16" height="5" rx="2.5" fill={ac.main} />
          <rect x="13" y="12" width="4" height="7" rx="1.5" fill={ac.dark} />
        </>
      )}
      {id === "sweater" && (
        <>
          <rect x="5" y="7" width="14" height="12" rx="4" fill={ac.main} />
          <path d="M5 13h14" stroke="#fff" strokeWidth="2" opacity="0.35" />
        </>
      )}
      {id === "vest" && (
        <>
          <path d="M5 19V8l5 1 2 7 2-7 5-1v11Z" fill={ac.main} />
          <circle cx="12" cy="11" r="1.6" fill={ac.dark} />
        </>
      )}
      {id === "dress" && (
        <>
          <path d="M8 7h8l3 12H5Z" fill={ac.main} />
          <path d="M8.5 7Q12 10.5 15.5 7" stroke="#fff" strokeWidth="2.2" fill="none" />
        </>
      )}
      {id === "cardigan" && (
        <>
          <rect x="5" y="7" width="14" height="12" rx="3" fill="#fff8f5" stroke={ac.main} strokeWidth="2.5" />
          <path d="M10 7v12M14 7v12" stroke={ac.main} strokeWidth="2.5" />
        </>
      )}
      {id === "true" && (
        <>
          <path d="M6 14q6-6 12 0" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M8 10.5L6.5 8M12 9V6.5M16 10.5L17.5 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export default function ProfileBuddyTab() {
  const { setUser } = useUser();
  const savedConfig = useBuddyStore((s) => s.config);
  const setStoreConfig = useBuddyStore((s) => s.setConfig);

  const [draft, setDraft] = useState<BuddyConfig>(savedConfig);
  const [previewMood, setPreviewMood] = useState<BuddyMoodId>("happy");
  const [previewReaction, setPreviewReaction] = useState<BuddyReactionId>(null);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);

  const [prevSavedConfig, setPrevSavedConfig] = useState(savedConfig);
  if (savedConfig !== prevSavedConfig) {
    setPrevSavedConfig(savedConfig);
    setDraft(savedConfig);
  }

  const isDirty = JSON.stringify(draft) !== JSON.stringify(savedConfig);
  const moodMeta = BUDDY_MOOD_META[previewMood];

  const handleStep = (stepper: StepperDef, dir: -1 | 1) => {
    const cur = stepper.items.findIndex((i) => i.id === draft[stepper.key]);
    const nextIdx =
      (cur + dir + stepper.items.length) % stepper.items.length;
    const nextVal = stepper.items[nextIdx].id;
    setDraft((prev) => ({
      ...prev,
      [stepper.key]: nextVal,
    }));
  };

  const handleRandomize = () => {
    const pick = <T extends string>(arr: Array<{ id: T }>): T =>
      arr[Math.floor(Math.random() * arr.length)].id;
    setDraft((prev) => ({
      ...prev,
      bodyColor: pick(BUDDY_BODY_COLORS),
      accentColor: pick(BUDDY_ACCENT_COLORS),
      hair: pick(BUDDY_HAIRS),
      outfit: pick(BUDDY_OUTFITS),
      hat: pick(BUDDY_HATS),
      lashes: Math.random() > 0.5,
    }));
  };

  const handleReset = () => {
    setDraft({ ...DEFAULT_BUDDY_CONFIG });
  };

  const handlePreviewReaction = (type: "income" | "expense") => {
    setPreviewReaction(type);
    setTimeout(() => setPreviewReaction(null), 1600);
  };

  const handleSave = async () => {
    const payload: BuddyConfig = {
      ...draft,
      name: draft.name.trim() || DEFAULT_BUDDY_CONFIG.name,
    };
    const serialized = JSON.stringify(payload);
    setSaving(true);
    try {
      await put<{ data: Profile }>("/profile", {
        buddy_config: serialized,
      });
      setStoreConfig(payload);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              userProfile: {
                ...prev.userProfile,
                buddyConfig: serialized,
              },
            }
          : prev
      );
      toastSuccess(`${payload.name} berhasil disimpan!`);
    } catch {
      toastError("Gagal menyimpan pengaturan buddy. Coba lagi ya.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_410px]">
        {/* Left: Live Character Preview */}
        <div
          className="relative flex flex-col items-center justify-center overflow-hidden border-b border-border p-6 text-center lg:border-b-0 lg:border-r lg:p-8"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
            const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
            setParallax({ x: nx, y: ny });
          }}
          onMouseLeave={() => setParallax({ x: 0, y: 0 })}
        >
          <div
            className="pointer-events-none absolute left-1/2 top-[42%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-300"
            style={{
              background: `radial-gradient(circle, ${moodMeta.glow} 0%, transparent 70%)`,
            }}
          />

          <p className="relative z-10 mb-5 rounded-full border border-dashed border-border px-3 py-1 text-xs text-muted-foreground">
            Tampil otomatis di header Dashboard &amp; Transaksi
          </p>

          <div className="relative z-10 flex flex-col items-center">
            <div
              className="h-48 w-48 sm:h-52 sm:w-52 rounded-full p-[5px] transition-shadow duration-300"
              style={{
                background: `conic-gradient(from 0deg, ${moodMeta.color}, color-mix(in srgb, ${moodMeta.color} 35%, transparent), ${moodMeta.color})`,
                boxShadow: `0 0 38px ${moodMeta.glow}`,
              }}
            >
              <div
                className="relative flex h-full w-full items-end justify-center overflow-hidden rounded-full bg-card"
                style={{
                  background: `radial-gradient(circle at 35% 28%, color-mix(in srgb, ${moodMeta.color} 20%, var(--card)), var(--card) 72%)`,
                }}
              >
                <NataBuddyAvatar
                  config={draft}
                  mood={previewMood}
                  reaction={previewReaction}
                  parallax={parallax}
                />
              </div>
            </div>
            <span className="relative z-10 -mt-3.5 rounded-full border border-border bg-card px-4 py-1 text-sm font-bold text-foreground shadow-md">
              {draft.name.trim() || "Nata"}
            </span>
          </div>

          <div className="relative z-10 mt-5 max-w-sm rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm text-foreground">
            <span
              className="mb-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
              style={{
                color: moodMeta.color,
                background: `color-mix(in srgb, ${moodMeta.color} 16%, transparent)`,
              }}
            >
              {moodMeta.tag}
            </span>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {moodMeta.defaultMessage}
            </p>
          </div>

          <div className="relative z-10 mt-4 flex flex-wrap justify-center gap-1.5">
            {MOOD_LIST.map((m) => {
              const meta = BUDDY_MOOD_META[m];
              const active = previewMood === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPreviewMood(m)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    active
                      ? "border-transparent text-white shadow-sm"
                      : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
                  }`}
                  style={
                    active
                      ? { background: meta.color }
                      : undefined
                  }
                >
                  {meta.label}
                </button>
              );
            })}
          </div>

          <div className="relative z-10 mt-3 flex flex-wrap justify-center gap-2 border-t border-dashed border-border pt-3">
            <button
              type="button"
              onClick={() => handlePreviewReaction("income")}
              className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-semibold text-foreground transition hover:border-emerald-500/60 hover:text-emerald-500"
            >
              ↗ Tes +Pemasukan
            </button>
            <button
              type="button"
              onClick={() => handlePreviewReaction("expense")}
              className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-semibold text-foreground transition hover:border-red-500/60 hover:text-red-500"
            >
              ↘ Tes -Pengeluaran
            </button>
          </div>
        </div>

        {/* Right: Stepper Customizer */}
        <div className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-foreground">
                Kustomisasi Buddy
              </h2>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRandomize}
                  className="h-8 rounded-full px-3 text-xs"
                >
                  <Shuffle className="mr-1 h-3.5 w-3.5" />
                  Acak
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleReset}
                  className="h-8 rounded-full px-3 text-xs"
                >
                  <RotateCcw className="mr-1 h-3.5 w-3.5" />
                  Reset
                </Button>
              </div>
            </div>

            <div className="mb-3.5">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <span>Nama Buddy</span>
                <span>{draft.name.length}/12</span>
              </div>
              <input
                type="text"
                maxLength={12}
                value={draft.name}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Nama asisten..."
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-semibold text-foreground outline-none transition focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-col gap-2.5">
              {STEPPERS.map((s) => {
                const idx = s.items.findIndex((i) => i.id === draft[s.key]);
                const safeIdx = idx >= 0 ? idx : 0;
                const item = s.items[safeIdx];
                return (
                  <div
                    key={s.key}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background/60 p-2 pl-2.5 transition hover:border-border/80"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
                        {renderSlotIcon(s, item, draft.accentColor)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          {s.category}
                        </div>
                        <div className="flex items-center gap-1.5 truncate text-sm font-bold text-foreground">
                          <span className="truncate">{item.label}</span>
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {safeIdx + 1}/{s.items.length}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStep(s, -1)}
                        aria-label={`${s.category} sebelumnya`}
                        className="inline-flex h-9 w-8 items-center justify-center rounded-xl border border-border bg-card text-foreground transition hover:border-emerald-500 hover:text-emerald-500 active:scale-95"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStep(s, 1)}
                        aria-label={`${s.category} berikutnya`}
                        className="inline-flex h-9 w-8 items-center justify-center rounded-xl border border-border bg-card text-foreground transition hover:border-emerald-500 hover:text-emerald-500 active:scale-95"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <Button
            type="button"
            data-guide-target="profile-buddy-save"
            disabled={saving || !isDirty}
            onClick={() => void handleSave()}
            className="mt-5 w-full rounded-full bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Menyimpan..." : "Simpan Pengaturan Buddy"}
          </Button>
        </div>
      </div>
    </div>
  );
}
