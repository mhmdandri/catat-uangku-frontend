"use client";

import { create } from "zustand";
import {
  BUDDY_MOOD_META,
  DEFAULT_BUDDY_CONFIG,
  parseBuddyConfig,
  type BuddyConfig,
  type BuddyMoodId,
  type BuddyReactionId,
} from "@/lib/types/buddy";

type BurstEvent = {
  id: number;
  type: "income" | "expense" | "transfer";
  label: string;
};

type BuddyState = {
  config: BuddyConfig;
  hydrated: boolean;
  moodLoaded: boolean;
  mood: BuddyMoodId;
  moodTag: string;
  moodMessage: string;
  reaction: BuddyReactionId;
  reactionTag: string | null;
  reactionMessage: string | null;
  burst: BurstEvent | null;
  bubbleOpen: boolean;
  setConfig: (config: BuddyConfig) => void;
  hydrateFromRaw: (raw?: string | null) => void;
  setMoodSnapshot: (snapshot: {
    mood: BuddyMoodId;
    tag: string;
    message: string;
  }) => void;
  triggerReaction: (params: {
    type: NonNullable<BuddyReactionId>;
    tag: string;
    message: string;
    burstType?: "income" | "expense" | "transfer";
    burstLabel?: string;
    durationMs?: number;
  }) => void;
  clearReaction: () => void;
  setBubbleOpen: (open: boolean) => void;
};

let reactionTimeout: ReturnType<typeof setTimeout> | null = null;
let reactionCleanupTimeout: ReturnType<typeof setTimeout> | null = null;
let burstCounter = 1;

export const useBuddyStore = create<BuddyState>((set) => ({
  config: { ...DEFAULT_BUDDY_CONFIG },
  hydrated: false,
  moodLoaded: false,
  mood: "idle",
  moodTag: BUDDY_MOOD_META.idle.tag,
  moodMessage: BUDDY_MOOD_META.idle.defaultMessage,
  reaction: null,
  reactionTag: null,
  reactionMessage: null,
  burst: null,
  bubbleOpen: false,

  setConfig: (config) => set({ config, hydrated: true }),

  hydrateFromRaw: (raw) =>
    set({
      config: parseBuddyConfig(raw),
      hydrated: true,
    }),

  setMoodSnapshot: ({ mood, tag, message }) =>
    set({ mood, moodTag: tag, moodMessage: message, moodLoaded: true }),

  triggerReaction: ({
    type,
    tag,
    message,
    burstType,
    burstLabel,
    durationMs = 2400,
  }) => {
    if (reactionTimeout) clearTimeout(reactionTimeout);
    if (reactionCleanupTimeout) clearTimeout(reactionCleanupTimeout);
    const nextBurst =
      burstType && burstLabel
        ? { id: burstCounter++, type: burstType, label: burstLabel }
        : null;

    set({
      reaction: type,
      reactionTag: tag,
      reactionMessage: message,
      burst: nextBurst,
      bubbleOpen: true,
    });

    reactionTimeout = setTimeout(() => {
      // Close bubble FIRST so text never flashes during fade-out transition!
      set({ bubbleOpen: false });
      reactionCleanupTimeout = setTimeout(() => {
        set({
          reaction: null,
          reactionTag: null,
          reactionMessage: null,
          burst: null,
        });
      }, 280);
    }, durationMs);
  },

  clearReaction: () => {
    if (reactionTimeout) clearTimeout(reactionTimeout);
    if (reactionCleanupTimeout) clearTimeout(reactionCleanupTimeout);
    set({
      reaction: null,
      reactionTag: null,
      reactionMessage: null,
      burst: null,
    });
  },

  setBubbleOpen: (open) => set({ bubbleOpen: open }),
}));
