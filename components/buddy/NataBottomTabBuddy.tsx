"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { Sparkles } from "lucide-react";
import { NataBuddyAvatar } from "@/components/buddy/NataBuddyAvatar";
import {
  BUDDY_MOOD_META,
  BUDDY_MOOD_MICRO_POOLS,
  computeBuddyMood,
  pickRandomMessage,
  type BuddyIdleMicroId,
  type BuddyMoodId,
} from "@/lib/types/buddy";
import { mapAssistantEmotionToAvatar } from "@/lib/assistantEmotion";
import { get } from "@/lib/axios";
import type { DashboardSummaryResponse } from "@/lib/types/dashboard";
import { useBuddyStore } from "@/store/useBuddyStore";
import { useAssistantStore } from "@/store/useAssistantStore";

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

type NataBottomTabBuddyProps = {
  isActive: boolean;
  suppressAutoBubble?: boolean;
};

export function NataBottomTabBuddy({
  isActive,
  suppressAutoBubble = false,
}: NataBottomTabBuddyProps) {
  const config = useBuddyStore((s) => s.config);
  const mood = useBuddyStore((s) => s.mood);
  const moodTag = useBuddyStore((s) => s.moodTag);
  const moodMessage = useBuddyStore((s) => s.moodMessage);
  const reaction = useBuddyStore((s) => s.reaction);
  const reactionTag = useBuddyStore((s) => s.reactionTag);
  const reactionMessage = useBuddyStore((s) => s.reactionMessage);
  const burst = useBuddyStore((s) => s.burst);
  const bubbleOpen = useBuddyStore((s) => s.bubbleOpen);
  const moodLoaded = useBuddyStore((s) => s.moodLoaded);
  const setMoodSnapshot = useBuddyStore((s) => s.setMoodSnapshot);
  const triggerReaction = useBuddyStore((s) => s.triggerReaction);

  const aiState = useAssistantStore((s) => s.aiState);
  const lastEmotion = useAssistantStore((s) => s.lastEmotion);
  const isFabMenuOpen = useAssistantStore((s) => s.isFabMenuOpen);
  const isWidgetOpen = useAssistantStore((s) => s.isWidgetOpen);
  const setWidgetOpen = useAssistantStore((s) => s.setWidgetOpen);

  const [isMobileViewport, setIsMobileViewport] = useState(
    () =>
      typeof window !== "undefined" &&
      !window.matchMedia("(min-width: 1024px)").matches
  );
  const [idleMicro, setIdleMicro] = useState<BuddyIdleMicroId>(null);
  const [autoMessage, setAutoMessage] = useState<string | null>(null);
  const [autoBubbleOpen, setAutoBubbleOpen] = useState(false);
  const [askBubbleVisible, setAskBubbleVisible] = useState(true);
  const [nightSleep, setNightSleep] = useState(false);

  const lastMicroRef = useRef<BuddyIdleMicroId>(null);
  const autoBubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const awakeUntilRef = useRef<number>(0);
  const pokeCountRef = useRef(0);
  const pokeResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressedRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (event: MediaQueryListEvent) =>
      setIsMobileViewport(!event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Sync buddy mood automatically on mobile (since header buddy is desktop-only)
  useEffect(() => {
    if (!isMobileViewport || moodLoaded) return;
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
  }, [isMobileViewport, moodLoaded, setMoodSnapshot]);

  // Night sleep mode check on mount (async to avoid hydration mismatch) & every minute
  useEffect(() => {
    if (!isMobileViewport) return;
    const syncNight = () =>
      setNightSleep(isNightHours() && Date.now() >= awakeUntilRef.current);
    const initial = window.setTimeout(syncNight, 0);
    const timer = window.setInterval(syncNight, 60000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [isMobileViewport]);

  useEffect(() => {
    return () => {
      if (pokeResetRef.current) clearTimeout(pokeResetRef.current);
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    };
  }, []);

  // Dismiss initial "Ask Nata AI" / auto-mood bubble on any pointer tap
  useEffect(() => {
    if (!isMobileViewport || (!askBubbleVisible && !autoBubbleOpen)) return;
    const dismiss = () => {
      setAskBubbleVisible(false);
      setAutoBubbleOpen(false);
    };
    document.addEventListener("pointerdown", dismiss, true);
    return () => document.removeEventListener("pointerdown", dismiss, true);
  }, [askBubbleVisible, autoBubbleOpen, isMobileViewport]);

  // Hide initial "Ask Nata AI" bubble after 5 seconds
  useEffect(() => {
    if (!isMobileViewport || !askBubbleVisible) return;
    const timer = window.setTimeout(() => setAskBubbleVisible(false), 5000);
    return () => window.clearTimeout(timer);
  }, [askBubbleVisible, isMobileViewport]);

  const effectiveMood: BuddyMoodId = nightSleep ? "sleepy" : mood;
  const [prevMoodKey, setPrevMoodKey] = useState(`${mood}|${moodMessage}`);
  const moodKey = `${mood}|${moodMessage}`;
  if (moodKey !== prevMoodKey) {
    setPrevMoodKey(moodKey);
    setAutoMessage(null);
  }

  // Periodic floating mood message bubble (migrated from NataHeaderBuddy for mobile)
  useEffect(() => {
    if (!isMobileViewport) return;
    const rotate = window.setInterval(() => {
      const state = useBuddyStore.getState();
      if (state.reaction || state.bubbleOpen) return;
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
      }, 4500);
    }, 35000);
    return () => {
      window.clearInterval(rotate);
      if (autoBubbleTimerRef.current) clearTimeout(autoBubbleTimerRef.current);
    };
  }, [isMobileViewport]);

  // Idle micro-animations (blink, wink, etc.)
  useEffect(() => {
    if (!isMobileViewport) return;
    const runMicro = () => {
      if (useBuddyStore.getState().reaction) return;
      const currentMood: BuddyMoodId =
        isNightHours() && Date.now() >= awakeUntilRef.current
          ? "sleepy"
          : useBuddyStore.getState().mood;
      const pool =
        BUDDY_MOOD_MICRO_POOLS[currentMood] ?? BUDDY_MOOD_MICRO_POOLS.idle;
      if (!pool.length) return;
      const choices = pool.filter((m) => m !== lastMicroRef.current);
      const picked =
        choices[Math.floor(Math.random() * choices.length)] ?? pool[0];
      lastMicroRef.current = picked;
      setIdleMicro(picked);

      const duration = picked === "blink" || picked === "wink" ? 1050 : 1750;
      window.setTimeout(() => {
        setIdleMicro((cur) => (cur === picked ? null : cur));
      }, duration);
    };

    const first = window.setTimeout(runMicro, 2000);
    const interval = window.setInterval(runMicro, 5000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, [isMobileViewport]);

  const aiVisual = mapAssistantEmotionToAvatar(lastEmotion, effectiveMood);
  const avatarMood = reaction ? effectiveMood : aiVisual.mood;
  const avatarReaction = reaction ?? aiVisual.reaction;
  const avatarIdleMicro = reaction ? null : (idleMicro ?? aiVisual.idleMicro);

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
    reactionTag ?? (nightSleep ? BUDDY_MOOD_META.sleepy.tag : moodTag);
  const displayMessage =
    reactionMessage ??
    autoMessage ??
    (nightSleep ? BUDDY_MOOD_META.sleepy.defaultMessage : moodMessage);

  const handlePoke = () => {
    if (pokeResetRef.current) clearTimeout(pokeResetRef.current);
    setAskBubbleVisible(false);
    setAutoBubbleOpen(false);

    const buddyName = config.name || "Nata";

    if (nightSleep) {
      awakeUntilRef.current = Date.now() + 60000;
      setNightSleep(false);
      triggerReaction({
        type: "tickle",
        tag: "Baru Bangun",
        message: `Eh hai! ${buddyName} bangun nih, ada yang mau dicatat malam ini?`,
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
        message: `Hei, jangan diganggu terus dong — ${buddyName} lagi hitung kas nih!`,
        burstType: "expense",
        burstLabel: "Hmm!",
        durationMs: 2500,
      });
    } else {
      triggerReaction({
        type: "angry",
        tag: "Ngambek!",
        message: `Aduh, ${buddyName} marah nih! (${count}x) Stop klik dulu ya!`,
        burstType: "expense",
        burstLabel: "Grr!",
        durationMs: 2800,
      });
    }

    pokeResetRef.current = setTimeout(() => {
      pokeCountRef.current = 0;
    }, 2900);
  };

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePointerDown = () => {
    longPressedRef.current = false;
    clearLongPressTimer();
    longPressTimerRef.current = setTimeout(() => {
      longPressedRef.current = true;
      handlePoke();
    }, 450);
  };

  const canShowPassiveBubble =
    !isActive && !suppressAutoBubble && !isFabMenuOpen && !isWidgetOpen;
  const showFullSpeechBubble =
    bubbleOpen || (autoBubbleOpen && canShowPassiveBubble);
  const showAskBubble =
    !showFullSpeechBubble && askBubbleVisible && canShowPassiveBubble;

  return (
    <div className="relative flex flex-col items-center justify-center">
      {/* Floating full speech bubble (reactions & periodic buddy messages) */}
      <div
        role="status"
        aria-live="polite"
        className={clsx(
          "pointer-events-none absolute bottom-[calc(100%+12px)] left-1/2 z-50 w-[250px] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-border bg-card px-3.5 py-2.5 text-center shadow-2xl transition-all duration-200",
          showFullSpeechBubble
            ? "translate-y-0 opacity-100"
            : "translate-y-1.5 opacity-0"
        )}
        style={{ backgroundColor: "var(--card)" }}
      >
        <span
          className="mb-1 inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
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
        <span
          className="absolute -bottom-[6px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b border-r border-border bg-card"
          style={{ backgroundColor: "var(--card)" }}
        />
      </div>

      {/* Initial compact "Ask Nata AI" bubble (migrated from NataFloatingWidget) */}
      <span
        aria-hidden="true"
        className={clsx(
          "pointer-events-none absolute bottom-[calc(100%+12px)] left-1/2 z-50 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-2xl border border-emerald-500/40 bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-lg transition-all duration-200",
          showAskBubble
            ? "translate-y-0 opacity-100"
            : "translate-y-1.5 opacity-0"
        )}
      >
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
        Ask Nata AI
        <span className="absolute -bottom-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b border-r border-emerald-500/40 bg-card" />
      </span>

      <Link
        href="/dashboard/assistant"
        data-guide-target="nav-assistant"
        aria-current={isActive ? "page" : undefined}
        aria-label={config.name ? `Buka ${config.name} AI` : "Buka Nata AI"}
        onPointerDown={handlePointerDown}
        onPointerUp={clearLongPressTimer}
        onPointerLeave={clearLongPressTimer}
        onPointerCancel={clearLongPressTimer}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => {
          clearLongPressTimer();
          if (longPressedRef.current) {
            e.preventDefault();
            longPressedRef.current = false;
            return;
          }
          setAskBubbleVisible(false);
          setAutoBubbleOpen(false);
          if (isWidgetOpen) setWidgetOpen(false);
          if (isActive) {
            e.preventDefault();
            handlePoke();
            return;
          }
          if (nightSleep) {
            handlePoke();
          }
        }}
        className={clsx(
          "group select-none flex flex-col items-center justify-center gap-0.5 pb-1 pt-0.5 text-[11px] whitespace-nowrap transition",
          isActive
            ? "font-medium text-emerald-600 dark:text-emerald-400"
            : "text-gray-600 dark:text-zinc-300"
        )}
      >
        <div
          key={burst?.id ?? "idle"}
          className={clsx(
            "relative -mt-4 h-12 w-12 shrink-0 rounded-full p-[2.5px] transition-transform duration-200 group-active:scale-95",
            isActive &&
              "ring-2 ring-emerald-500/40 ring-offset-2 ring-offset-card",
            ringAnim
          )}
          style={{
            background: `conic-gradient(from 0deg, ${activeMeta.color}, color-mix(in srgb, ${activeMeta.color} 35%, transparent), ${activeMeta.color})`,
            boxShadow: `0 4px 14px ${activeMeta.glow}`,
          }}
        >
          <div
            className="relative flex h-full w-full items-end justify-center overflow-hidden rounded-full bg-card"
            style={{
              background: `radial-gradient(circle at 35% 28%, color-mix(in srgb, ${activeMeta.color} 20%, var(--card)), var(--card) 72%)`,
            }}
          >
            <NataBuddyAvatar
              config={config}
              mood={avatarMood}
              aiState={aiState}
              reaction={avatarReaction}
              idleMicro={avatarIdleMicro}
              tight
            />
          </div>

          {/* Burst pill + mini confetti on income/expense/transfer */}
          {burst && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <span
                className={clsx(
                  "nata-burst-pill absolute -top-1 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold text-white shadow-md whitespace-nowrap",
                  burst.type === "income"
                    ? "bg-emerald-500"
                    : burst.type === "transfer"
                      ? "bg-sky-500"
                      : "bg-red-400"
                )}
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
                          background:
                            CONFETTI_COLORS[i % CONFETTI_COLORS.length],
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

        <span className="max-w-[68px] truncate leading-none">
          {config.name || "Nata AI"}
        </span>
      </Link>
    </div>
  );
}
