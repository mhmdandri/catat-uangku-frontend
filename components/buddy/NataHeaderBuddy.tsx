"use client";

import { useEffect, useRef, useState } from "react";
import { NataBuddyAvatar } from "@/components/buddy/NataBuddyAvatar";
import {
  BUDDY_MOOD_META,
  BUDDY_MOOD_MICRO_POOLS,
  computeBuddyMood,
  pickRandomMessage,
  type BuddyIdleMicroId,
  type BuddyMoodId,
} from "@/lib/types/buddy";
import { get } from "@/lib/axios";
import type { DashboardSummaryResponse } from "@/lib/types/dashboard";
import { useBuddyStore } from "@/store/useBuddyStore";

const isNightHours = () => {
  const hour = new Date().getHours();
  return hour >= 22 || hour < 5;
};

const CONFETTI_COLORS = [
  "#10b981",
  "#34d399",
  "#fde047",
  "#38bdf8",
  "#f472b6",
  "#a78bfa",
];

export function NataHeaderBuddy() {
  const config = useBuddyStore((s) => s.config);
  const mood = useBuddyStore((s) => s.mood);
  const moodTag = useBuddyStore((s) => s.moodTag);
  const moodMessage = useBuddyStore((s) => s.moodMessage);
  const reaction = useBuddyStore((s) => s.reaction);
  const reactionTag = useBuddyStore((s) => s.reactionTag);
  const reactionMessage = useBuddyStore((s) => s.reactionMessage);
  const burst = useBuddyStore((s) => s.burst);
  const bubbleOpen = useBuddyStore((s) => s.bubbleOpen);
  const triggerReaction = useBuddyStore((s) => s.triggerReaction);

  const moodLoaded = useBuddyStore((s) => s.moodLoaded);
  const setMoodSnapshot = useBuddyStore((s) => s.setMoodSnapshot);
  const [hovered, setHovered] = useState(false);
  const [idleMicro, setIdleMicro] = useState<BuddyIdleMicroId>(null);
  const [autoMessage, setAutoMessage] = useState<string | null>(null);
  const [autoBubbleOpen, setAutoBubbleOpen] = useState(false);
  const [nightSleep, setNightSleep] = useState(false);
  const awakeUntilRef = useRef<number>(0);
  const lastMicroRef = useRef<BuddyIdleMicroId>(null);
  const pokeCountRef = useRef(0);
  const pokeResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoBubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync mood automatically when user lands directly on /dashboard/transactions
  useEffect(() => {
    if (moodLoaded) return;
    let cancelled = false;
    const syncMood = async () => {
      try {
        const res = await get<DashboardSummaryResponse>(
          "/dashboard/summary?months=1"
        );
        if (cancelled || !res.data) return;
        const cm = res.data.current_month;
        const primarySummary =
          res.data.accounts_summary?.find((s) => s.currency === "IDR") ??
          res.data.accounts_summary?.[0];
        setMoodSnapshot(
          computeBuddyMood({
            totalIncome: cm?.total_income ?? 0,
            totalExpense: cm?.total_expense ?? 0,
            transactionCount: cm?.transaction_count ?? 0,
            accountCount: res.data.accounts?.length ?? 0,
            totalBalance: primarySummary?.totalBalance ?? 0,
            topCategoryName: res.data.expense_by_category?.[0]?.name,
          })
        );
      } catch {
        // silent fallback to default idle mood
      }
    };
    void syncMood();
    return () => {
      cancelled = true;
    };
  }, [moodLoaded, setMoodSnapshot]);

  // Automatic sleep mode during night hours (22:00–05:00 local time)
  useEffect(() => {
    const checkNight = () => {
      setNightSleep(isNightHours() && Date.now() >= awakeUntilRef.current);
    };
    checkNight();
    const timer = setInterval(checkNight, 60000);
    return () => clearInterval(timer);
  }, []);

  const effectiveMood: BuddyMoodId = nightSleep ? "sleepy" : mood;

  const [prevMoodSync, setPrevMoodSync] = useState({ mood, moodMessage });
  if (prevMoodSync.mood !== mood || prevMoodSync.moodMessage !== moodMessage) {
    setPrevMoodSync({ mood, moodMessage });
    setAutoMessage(null);
  }

  useEffect(() => {
    const rotate = setInterval(() => {
      const state = useBuddyStore.getState();
      if (state.reaction) return;
      const currentMood: BuddyMoodId =
        isNightHours() && Date.now() >= awakeUntilRef.current
          ? "sleepy"
          : state.mood;
      setAutoMessage((prev) =>
        pickRandomMessage(currentMood, prev ?? state.moodMessage)
      );
      setAutoBubbleOpen(true);
      if (autoBubbleTimerRef.current) clearTimeout(autoBubbleTimerRef.current);
      autoBubbleTimerRef.current = setTimeout(() => {
        setAutoBubbleOpen(false);
      }, 4000);
    }, 35000);
    return () => {
      clearInterval(rotate);
      if (autoBubbleTimerRef.current) clearTimeout(autoBubbleTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const runMicro = () => {
      if (useBuddyStore.getState().reaction) return;
      const currentMood: BuddyMoodId =
        isNightHours() && Date.now() >= awakeUntilRef.current
          ? "sleepy"
          : useBuddyStore.getState().mood;
      const pool =
        BUDDY_MOOD_MICRO_POOLS[currentMood] ??
        BUDDY_MOOD_MICRO_POOLS.idle;
      if (!pool.length) return;
      const choices = pool.filter((m) => m !== lastMicroRef.current);
      const picked =
        choices[Math.floor(Math.random() * choices.length)] ?? pool[0];
      lastMicroRef.current = picked;
      setIdleMicro(picked);

      const duration = picked === "blink" || picked === "wink" ? 1050 : 1750;
      setTimeout(() => {
        setIdleMicro((cur) => (cur === picked ? null : cur));
      }, duration);
    };

    const first = setTimeout(runMicro, 2000);
    const interval = setInterval(runMicro, 5000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (pokeResetRef.current) clearTimeout(pokeResetRef.current);
    };
  }, []);

  const handlePoke = () => {
    if (pokeResetRef.current) clearTimeout(pokeResetRef.current);

    if (nightSleep) {
      awakeUntilRef.current = Date.now() + 60000;
      setNightSleep(false);
      triggerReaction({
        type: "tickle",
        tag: "Baru Bangun",
        message: `Eh hai! ${config.name} bangun nih, ada yang mau dicatat malam ini?`,
        burstType: "transfer",
        burstLabel: "Hai!",
        durationMs: 2600,
      });
      return;
    }

    pokeCountRef.current += 1;
    const count = pokeCountRef.current;

    if (count <= 2) {
      triggerReaction({
        type: "tickle",
        tag: "Senang",
        message: "Hehe, geli tau! Ada transaksi baru hari ini?",
        burstType: "income",
        burstLabel: "Hehe!",
        durationMs: 2200,
      });
    } else if (count <= 4) {
      triggerReaction({
        type: "confused",
        tag: "Bingung",
        message: `Eh, kok dipencet terus? (${count}x)`,
        burstType: "income",
        burstLabel: "??",
        durationMs: 2400,
      });
    } else if (count <= 6) {
      triggerReaction({
        type: "annoyed",
        tag: "Terganggu",
        message: `Hei, jangan diganggu terus dong — ${config.name} lagi hitung kas nih!`,
        burstType: "expense",
        burstLabel: "Hmm!",
        durationMs: 2500,
      });
    } else {
      triggerReaction({
        type: "angry",
        tag: "Ngambek!",
        message: `Aduh, ${config.name} marah nih! (${count}x) Stop klik dulu ya!`,
        burstType: "expense",
        burstLabel: "Grr!",
        durationMs: 2800,
      });
    }

    pokeResetRef.current = setTimeout(() => {
      pokeCountRef.current = 0;
    }, 2900);
  };

  const activeMeta =
    reaction === "income" || reaction === "tickle"
      ? BUDDY_MOOD_META.happy
      : reaction === "transfer" || reaction === "confused"
        ? BUDDY_MOOD_META.balanced
        : reaction === "expense" || reaction === "angry"
          ? BUDDY_MOOD_META.alert
          : reaction === "annoyed"
            ? BUDDY_MOOD_META.worried
            : BUDDY_MOOD_META[effectiveMood];

  const ringAnim =
    reaction === "angry"
      ? "nata-ring-angry"
      : reaction === "income" || reaction === "tickle" || reaction === "transfer"
        ? "nata-ring-income"
        : reaction
          ? "nata-ring-expense"
          : "";

  const displayTag =
    reactionTag ??
    (nightSleep ? BUDDY_MOOD_META.sleepy.tag : moodTag);
  const displayMessage =
    reactionMessage ??
    autoMessage ??
    (nightSleep ? BUDDY_MOOD_META.sleepy.defaultMessage : moodMessage);
  const showBubble = hovered || bubbleOpen || autoBubbleOpen;

  return (
    <div
      className="relative flex flex-col items-center shrink-0"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        type="button"
        onClick={handlePoke}
        aria-label={`Interaksi dengan ${config.name}`}
        className="group relative flex flex-col items-center focus:outline-none cursor-pointer"
      >
        <div
          key={burst?.id ?? "idle"}
          className={`relative h-12 w-12 sm:h-14 sm:w-14 lg:h-16 lg:w-16 shrink-0 rounded-full p-[3px] transition-transform duration-200 group-hover:scale-105 ${ringAnim}`}
          style={{
            background: `conic-gradient(from 0deg, ${activeMeta.color}, color-mix(in srgb, ${activeMeta.color} 35%, transparent), ${activeMeta.color})`,
            boxShadow: `0 0 18px ${activeMeta.glow}`,
          }}
        >
          <div
            className="relative h-full w-full overflow-hidden rounded-full bg-card flex items-end justify-center"
            style={{
              background: `radial-gradient(circle at 35% 28%, color-mix(in srgb, ${activeMeta.color} 20%, var(--card)), var(--card) 72%)`,
            }}
          >
            <NataBuddyAvatar
              config={config}
              mood={effectiveMood}
              reaction={reaction}
              idleMicro={idleMicro}
              tight
            />
          </div>

          {/* Burst pill + mini confetti on income/expense */}
          {burst && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <span
                className={`nata-burst-pill absolute top-1 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md whitespace-nowrap ${
                  burst.type === "income"
                    ? "bg-emerald-500"
                    : burst.type === "transfer"
                      ? "bg-sky-500"
                      : "bg-red-400"
                }`}
              >
                {burst.label}
              </span>
              {reaction === "income" &&
                Array.from({ length: 8 }).map((_, i) => {
                  const spread = (i - 3.5) * 10;
                  const lift = -26 - (i % 3) * 8;
                  return (
                    <span
                      key={i}
                      className="nata-confetti absolute h-1.5 w-1 rounded-[1px]"
                      style={
                        {
                          background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                          "--nata-cx": `${spread}px`,
                          "--nata-cy": `${lift}px`,
                          animationDelay: `${(i % 4) * 0.04}s`,
                        } as React.CSSProperties
                      }
                    />
                  );
                })}
            </div>
          )}
        </div>

        <span className="relative z-10 -mt-2.5 max-w-[100px] truncate rounded-full border border-border bg-card px-2.5 py-[1px] text-[10px] font-bold leading-tight text-foreground shadow-sm">
          {config.name || "Nata"}
        </span>
      </button>

      {/* Floating speech bubble popover */}
      <div
        className={`absolute left-1/2 top-[calc(100%+10px)] z-50 w-[260px] min-w-[260px] sm:w-[310px] sm:min-w-[310px] -translate-x-1/2 rounded-2xl border border-border bg-card px-4 py-3 text-center shadow-2xl transition-all duration-200 ${
          showBubble
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-1.5 opacity-0"
        }`}
        style={{ backgroundColor: "var(--card)" }}
      >
        <div
          className="absolute -top-[6px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-l border-t border-border bg-card"
          style={{ backgroundColor: "var(--card)" }}
        />
        <span
          className="mb-1.5 inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider"
          style={{
            color: activeMeta.color,
            background: `color-mix(in srgb, ${activeMeta.color} 16%, transparent)`,
          }}
        >
          {displayTag}
        </span>
        <p className="text-xs leading-relaxed text-foreground">
          {displayMessage}
        </p>
      </div>
    </div>
  );
}
