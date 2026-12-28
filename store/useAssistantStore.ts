import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { post } from "@/lib/axios";
import type {
  ApprovalCardStatus,
  AssistantChatApiResponse,
  AssistantMessage,
  BuddyAIState,
} from "@/lib/types/assistant";

interface AssistantStoreState {
  isWidgetOpen: boolean;
  isFabMenuOpen: boolean;
  messages: AssistantMessage[];
  isLoading: boolean;
  aiState: BuddyAIState;
  setWidgetOpen: (open: boolean) => void;
  setFabMenuOpen: (open: boolean) => void;
  toggleWidget: () => void;
  sendMessage: (
    rawText: string,
    opts?: { localImageUrl?: string; displayContent?: string }
  ) => Promise<void>;
  finishStreaming: (messageId: string) => void;
  updateCardStatus: (
    messageId: string,
    status: ApprovalCardStatus,
    cardIndex?: number
  ) => void;
  clearMessages: () => void;
}

const WELCOME_MESSAGE: AssistantMessage = {
  id: "nata-welcome",
  role: "assistant",
  content:
    "Halo! Nata siap bantu cek arus kas, cari catatan lama, atau buatkan draf transaksi baru. Mau mulai dari mana?",
  createdAt: Date.now(),
};

let streamingTimer: ReturnType<typeof setInterval> | null = null;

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
      const cardStatuses: Record<number, ApprovalCardStatus> = {};
      actions.forEach((_, idx) => {
        cardStatuses[idx] = "pending";
      });
      const assistantId = makeId("assistant");

      const assistantMsg: AssistantMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        fullContent: fullReply,
        emotion,
        isStreaming: true,
        action: actions[0] ?? null,
        actions,
        cardStatus: actions.length > 0 ? "pending" : undefined,
        cardStatuses: actions.length > 0 ? cardStatuses : undefined,
        quickLink,
        createdAt: Date.now(),
      };

      set((state) => ({
        messages: [...state.messages, assistantMsg],
        isLoading: false,
        aiState: "typing",
      }));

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
      },
    }
  )
);
