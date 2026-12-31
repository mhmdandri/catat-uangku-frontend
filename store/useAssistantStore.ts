import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { get, post } from "@/lib/axios";
import type {
  ApprovalCardStatus,
  AssistantChatApiResponse,
  AssistantMessage,
  AssistantSuggestionsResponse,
  BuddyAIEmotion,
  BuddyAIState,
  QuickLink,
} from "@/lib/types/assistant";

interface AssistantStoreState {
  isWidgetOpen: boolean;
  isFabMenuOpen: boolean;
  messages: AssistantMessage[];
  isLoading: boolean;
  aiState: BuddyAIState;
  lastEmotion: BuddyAIEmotion | null;
  starterPrompts: string[] | null;
  setWidgetOpen: (open: boolean) => void;
  setFabMenuOpen: (open: boolean) => void;
  toggleWidget: () => void;
  sendMessage: (
    rawText: string,
    opts?: {
      localImageUrl?: string;
      displayContent?: string;
      /** Langsung tampilkan balasan penuh tanpa efek typewriter (mis. mode panggilan). */
      skipTypewriter?: boolean;
      /** Minta backend memakai prompt/addendum khusus mode suara/panggilan. */
      voiceMode?: boolean;
    }
  ) => Promise<void>;
  finishStreaming: (messageId: string) => void;
  updateCardStatus: (
    messageId: string,
    status: ApprovalCardStatus,
    cardIndex?: number
  ) => void;
  clearMessages: () => void;
  loadStarterPrompts: () => Promise<void>;
}

export const FALLBACK_STARTER_PROMPTS = [
  "Cek saldo semua rekening saya",
  "Pengeluaran terbesar bulan ini apa?",
  "Bandingkan periode ini dengan sebelumnya",
  "Catat pengeluaran ",
];

function normalizePrompts(raw: unknown, limit: number): string[] {
  if (!Array.isArray(raw)) return [];
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const text = item.trimStart();
    if (!text.trim()) continue;
    if (result.includes(text)) continue;
    result.push(text);
    if (result.length >= limit) break;
  }
  return result;
}

const WELCOME_MESSAGE: AssistantMessage = {
  id: "nata-welcome",
  role: "assistant",
  content:
    "Halo! Nata siap bantu cek arus kas, cari catatan lama, atau buatkan draf transaksi baru. Mau mulai dari mana?",
  createdAt: Date.now(),
};

let streamingTimer: ReturnType<typeof setInterval> | null = null;
let starterPromptsRequest: Promise<string[]> | null = null;

function requestStarterPrompts(): Promise<string[]> {
  if (!starterPromptsRequest) {
    starterPromptsRequest = get<AssistantSuggestionsResponse>(
      "/assistant/suggestions"
    )
      .then((res) => {
        const prompts = normalizePrompts(res?.data?.prompts, 4);
        return prompts.length > 0 ? prompts : FALLBACK_STARTER_PROMPTS;
      })
      .catch(() => FALLBACK_STARTER_PROMPTS)
      .finally(() => {
        starterPromptsRequest = null;
      });
  }
  return starterPromptsRequest;
}

function stopStreamingTimer() {
  if (streamingTimer) {
    clearInterval(streamingTimer);
    streamingTimer = null;
  }
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useAssistantStore = create<AssistantStoreState>()(
  persist(
    (set, get) => ({
  isWidgetOpen: false,
  isFabMenuOpen: false,
  messages: [WELCOME_MESSAGE],
  isLoading: false,
  aiState: null,
  lastEmotion: null,
  starterPrompts: null,

  setWidgetOpen: (open) => set({ isWidgetOpen: open }),
  setFabMenuOpen: (open) => set({ isFabMenuOpen: open }),
  toggleWidget: () => set((s) => ({ isWidgetOpen: !s.isWidgetOpen })),

  finishStreaming: (messageId) => {
    stopStreamingTimer();
    set((state) => ({
      aiState: state.isLoading ? state.aiState : null,
      messages: state.messages.map((m) =>
        m.id === messageId
          ? {
              ...m,
              content: m.fullContent ?? m.content,
              fullContent: undefined,
              isStreaming: false,
            }
          : m
      ),
    }));
  },

  updateCardStatus: (messageId, status, cardIndex = 0) => {
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === messageId
          ? {
              ...m,
              cardStatus: cardIndex === 0 ? status : m.cardStatus,
              cardStatuses: {
                ...(m.cardStatuses ?? {}),
                [cardIndex]: status,
              },
            }
          : m
      ),
    }));
  },

  loadStarterPrompts: async () => {
    if (get().starterPrompts !== null) return;
    const prompts = await requestStarterPrompts();
    if (get().starterPrompts === null) {
      set({ starterPrompts: prompts });
    }
  },

  clearMessages: () => {
    stopStreamingTimer();
    get().messages.forEach((m) => {
      if (m.localImageUrl && m.localImageUrl.startsWith("blob:")) {
        URL.revokeObjectURL(m.localImageUrl);
      }
    });
    set({
      messages: [{ ...WELCOME_MESSAGE, id: makeId("nata-welcome"), createdAt: Date.now() }],
      isLoading: false,
      aiState: null,
      lastEmotion: null,
    });
  },

  sendMessage: async (rawText, opts) => {
    const text = rawText.trim();
    if (!text || get().isLoading) return;

    // Immediately finish any active fake-streaming message
    const streamingMsg = get().messages.find((m) => m.isStreaming);
    if (streamingMsg) {
      get().finishStreaming(streamingMsg.id);
    }

    const historyPayload = get()
      .messages.filter((m) => m.id !== "nata-welcome" && !m.isError)
      .slice(-8)
      .map((m) => {
        let content = m.fullContent ?? m.content;
        if (m.action) {
          content += `\n[Draft transaksi ${m.action.title} Rp${m.action.amount} sudah ditampilkan ke user]`;
        }
        return { role: m.role, content };
      });

    const userMsg: AssistantMessage = {
      id: makeId("user"),
      role: "user",
      content: text,
      displayContent: opts?.displayContent,
      localImageUrl: opts?.localImageUrl,
      createdAt: Date.now(),
    };

    set((state) => ({
      messages: [...state.messages, userMsg],
      isLoading: true,
      aiState: "thinking",
    }));

    try {
      const response = await post<AssistantChatApiResponse>("/assistant/chat", {
        message: text,
        history: historyPayload,
        voice_mode: opts?.voiceMode === true,
      });

      const fullReply =
        response?.data?.reply?.trim() ||
        "Maaf, Nata belum bisa menjawab sekarang. Boleh coba lagi sebentar lagi ya.";
      const emotion = response?.data?.emotion ?? "balanced";
      const rawActions = response?.data?.actions;
      const action = response?.data?.action ?? null;
      const actions =
        rawActions && rawActions.length > 0
          ? rawActions
          : action
            ? [action]
            : [];
      const quickLink = response?.data?.quick_link ?? null;
      const rawQuickLinks = response?.data?.quick_links;
      const quickLinks: QuickLink[] = Array.isArray(rawQuickLinks)
        ? rawQuickLinks.filter(
            (link): link is QuickLink =>
              Boolean(link) &&
              typeof link.label === "string" &&
              typeof link.href === "string" &&
              link.label.trim().length > 0 &&
              link.href.startsWith("/")
          )
        : [];
      const suggestedPrompts = normalizePrompts(
        response?.data?.suggested_prompts,
        3
      );
      const cardStatuses: Record<number, ApprovalCardStatus> = {};
      actions.forEach((_, idx) => {
        cardStatuses[idx] = "pending";
      });
      const assistantId = makeId("assistant");

      const skipTypewriter = opts?.skipTypewriter === true;
      const assistantMsg: AssistantMessage = {
        id: assistantId,
        role: "assistant",
        content: skipTypewriter ? fullReply : "",
        fullContent: skipTypewriter ? undefined : fullReply,
        emotion,
        isStreaming: !skipTypewriter,
        action: actions[0] ?? null,
        actions,
        cardStatus: actions.length > 0 ? "pending" : undefined,
        cardStatuses: actions.length > 0 ? cardStatuses : undefined,
        quickLink,
        quickLinks: quickLinks.length > 0 ? quickLinks : undefined,
        suggestedPrompts:
          suggestedPrompts.length > 0 ? suggestedPrompts : undefined,
        createdAt: Date.now(),
      };

      set((state) => ({
        messages: [...state.messages, assistantMsg],
        isLoading: false,
        aiState: skipTypewriter ? null : "typing",
        lastEmotion: emotion,
      }));

      if (skipTypewriter) return;

      // Fake streaming (typewriter effect)
      const chars = Array.from(fullReply);
      const step = Math.max(2, Math.ceil(chars.length / 45));
      let index = 0;

      stopStreamingTimer();
      streamingTimer = setInterval(() => {
        index = Math.min(chars.length, index + step);
        const partial = chars.slice(0, index).join("");
        const done = index >= chars.length;

        set((state) => ({
          aiState: done ? null : "typing",
          messages: state.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: partial,
                  isStreaming: !done,
                  fullContent: done ? undefined : fullReply,
                }
              : m
          ),
        }));

        if (done) {
          stopStreamingTimer();
        }
      }, 22);
    } catch (err) {
      const maybeAxiosErr = err as {
        response?: { data?: { error?: string } };
        message?: string;
      };
      const apiError = maybeAxiosErr?.response?.data?.error;
      const errMsg =
        typeof apiError === "string" && apiError.trim().length > 0
          ? apiError
          : maybeAxiosErr?.message
            ? maybeAxiosErr.message
            : "Nata sedang istirahat sebentar. Coba kirim lagi ya.";

      set((state) => ({
        isLoading: false,
        aiState: null,
        lastEmotion: "confused",
        messages: [
          ...state.messages,
          {
            id: makeId("assistant-err"),
            role: "assistant",
            content: errMsg,
            isError: true,
            createdAt: Date.now(),
          },
        ],
      }));
    }
  },
    }),
    {
      name: "natakas-nata-assistant",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        messages: state.messages.slice(-40).map((m) => ({
          ...m,
          content: m.fullContent ?? m.content,
          fullContent: undefined,
          localImageUrl: undefined,
          isStreaming: false,
        })),
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.isLoading = false;
        state.aiState = null;
        const lastAssistant = [...state.messages]
          .reverse()
          .find((m) => m.role === "assistant" && !m.isError && m.emotion);
        state.lastEmotion = lastAssistant?.emotion ?? null;
      },
    }
  )
);
