import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Preferences } from "@/lib/types/profile";

export type NotificationPreferenceKey = keyof Preferences["notifications"];

interface PreferencesStore {
  currency: string;
  language: string;
  notifications: Preferences["notifications"];
  profilePublic: boolean;
  setCurrency: (currency: string) => void;
  setLanguage: (language: string) => void;
  setNotification: (key: NotificationPreferenceKey, value: boolean) => void;
  setProfilePublic: (value: boolean) => void;
}

export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set) => ({
      currency: "IDR",
      language: "id",
      notifications: {
        email: true,
        push: true,
        budgetAlert: true,
        transactionReminder: false,
      },
      profilePublic: false,

      setCurrency: (currency) => set({ currency }),
      setLanguage: (language) => set({ language }),
      setNotification: (key, value) =>
        set((state) => ({
          notifications: {
            ...state.notifications,
            [key]: value,
          },
        })),
      setProfilePublic: (profilePublic) => set({ profilePublic }),
    }),
    {
      name: "preferences-storage",
    }
  )
);
