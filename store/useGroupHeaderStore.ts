import { create } from "zustand";
import type { GroupRole } from "@/lib/types/group";

export type GroupHeaderInfo = {
  groupId: string;
  name: string;
  type: string;
  role?: GroupRole;
  onEditGroup?: () => void;
  onDeleteGroup?: () => void;
};

type GroupHeaderState = {
  groupHeader: GroupHeaderInfo | null;
  hasError: boolean;
  setGroupHeader: (info: GroupHeaderInfo) => void;
  setGroupHeaderError: () => void;
  clearGroupHeader: () => void;
};

export const useGroupHeaderStore = create<GroupHeaderState>((set) => ({
  groupHeader: null,
  hasError: false,
  setGroupHeader: (info) => set({ groupHeader: info, hasError: false }),
  setGroupHeaderError: () => set({ groupHeader: null, hasError: true }),
  clearGroupHeader: () => set({ groupHeader: null, hasError: false }),
}));
