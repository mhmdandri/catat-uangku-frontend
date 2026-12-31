"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type GuideState = {
  activeFlowId: string | null;
  stepIndex: number;
  startedAt: number | null;
  lastTriggeredMessageId: string | null;
  startGuide: (flowId: string, messageId?: string) => void;
  nextStep: () => void;
  stopGuide: () => void;
};

export const useGuideStore = create<GuideState>()(
  persist(
    (set) => ({
      activeFlowId: null,
      stepIndex: 0,
      startedAt: null,
      lastTriggeredMessageId: null,
      startGuide: (flowId, messageId) =>
        set((state) => ({
          activeFlowId: flowId,
          stepIndex: 0,
          startedAt: Date.now(),
          lastTriggeredMessageId:
            messageId ?? state.lastTriggeredMessageId,
        })),
      nextStep: () =>
        set((state) => ({ stepIndex: state.stepIndex + 1 })),
      stopGuide: () =>
        set({ activeFlowId: null, stepIndex: 0, startedAt: null }),
    }),
    {
      name: "natakas-nata-guide",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
