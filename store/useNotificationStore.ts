import { create } from "zustand";
import { del, get, post, put } from "@/lib/axios";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import { toastError, toastSuccess } from "@/lib/toast";
import type {
  NotificationItem,
  NotificationListResponse,
  NotificationMarkAllReadResponse,
  NotificationMarkReadResponse,
  NotificationUnreadCountResponse,
} from "@/lib/types/notification";

type RespondInvitationResult = {
  ok: boolean;
  groupId?: string | null;
};

type NotificationState = {
  unreadCount: number;
  recentItems: NotificationItem[];
  isLoadingRecent: boolean;
  hasLoadedRecent: boolean;
  isMarkingAll: boolean;
  mutatingIds: Record<string, boolean>;
  lastFetchedUnreadAt: number | null;
  syncVersion: number;

  fetchUnreadCount: () => Promise<void>;
  fetchRecent: (limit?: number) => Promise<void>;
  setUnreadCount: (count: number) => void;
  markAsRead: (id: string, opts?: { silent?: boolean }) => Promise<boolean>;
  markAllAsRead: () => Promise<boolean>;
  deleteNotification: (id: string) => Promise<boolean>;
  respondInvitation: (
    item: NotificationItem,
    action: "accept" | "decline"
  ) => Promise<RespondInvitationResult>;
  bumpSyncVersion: () => void;
  reset: () => void;
};

const initialState = {
  unreadCount: 0,
  recentItems: [] as NotificationItem[],
  isLoadingRecent: false,
  hasLoadedRecent: false,
  isMarkingAll: false,
  mutatingIds: {} as Record<string, boolean>,
  lastFetchedUnreadAt: null as number | null,
  syncVersion: 0,
};

export const useNotificationStore = create<NotificationState>((set, getState) => ({
  ...initialState,

  fetchUnreadCount: async () => {
    try {
      const res = await get<NotificationUnreadCountResponse>(
        "/notifications/unread-count"
      );
      if (typeof res?.unread_count === "number") {
        set({
          unreadCount: Math.max(0, res.unread_count),
          lastFetchedUnreadAt: Date.now(),
        });
      }
    } catch {
      // Background polling should fail silently without spamming error toasts.
    }
  },

  fetchRecent: async (limit = 8) => {
    set({ isLoadingRecent: true });
    try {
      const res = await get<NotificationListResponse>(
        `/notifications?page=1&limit=${limit}`
      );
      set({
        recentItems: res?.data ?? [],
        unreadCount:
          typeof res?.unread_count === "number"
            ? Math.max(0, res.unread_count)
            : getState().unreadCount,
        hasLoadedRecent: true,
        lastFetchedUnreadAt: Date.now(),
      });
    } catch (err) {
      toastError(
        getFriendlyErrorMessage(err, {
          context: "notification",
          fallback: "Gagal memuat notifikasi terbaru.",
        })
      );
    } finally {
      set({ isLoadingRecent: false });
    }
  },

  setUnreadCount: (count) => set({ unreadCount: Math.max(0, count) }),

  markAsRead: async (id, opts) => {
    const prevRecent = getState().recentItems;
    const prevUnread = getState().unreadCount;
    const target = prevRecent.find((item) => item.id === id);
    const wasUnread = target ? !target.is_read : true;
    const nowIso = new Date().toISOString();

    set((state) => ({
      mutatingIds: { ...state.mutatingIds, [id]: true },
      recentItems: state.recentItems.map((item) =>
        item.id === id && !item.is_read
          ? { ...item, is_read: true, read_at: nowIso }
          : item
      ),
      unreadCount: wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
    }));

    try {
      const res = await put<NotificationMarkReadResponse>(
        `/notifications/${id}/read`
      );
      set((state) => {
        const nextMutating = { ...state.mutatingIds };
        delete nextMutating[id];
        return {
          mutatingIds: nextMutating,
          recentItems: res?.data
            ? state.recentItems.map((item) =>
                item.id === id ? res.data : item
              )
            : state.recentItems,
          syncVersion: state.syncVersion + 1,
        };
      });
      void getState().fetchUnreadCount();
      return true;
    } catch (err) {
      set((state) => {
        const nextMutating = { ...state.mutatingIds };
        delete nextMutating[id];
        return {
          mutatingIds: nextMutating,
          recentItems: prevRecent,
          unreadCount: prevUnread,
        };
      });
      if (!opts?.silent) {
        toastError(
          getFriendlyErrorMessage(err, {
            context: "notification",
            fallback: "Gagal menandai notifikasi sudah dibaca.",
          })
        );
      }
      return false;
    }
  },

  markAllAsRead: async () => {
    if (getState().isMarkingAll) return false;
    const prevRecent = getState().recentItems;
    const prevUnread = getState().unreadCount;
    const nowIso = new Date().toISOString();

    set((state) => ({
      isMarkingAll: true,
      unreadCount: 0,
      recentItems: state.recentItems.map((item) =>
        item.is_read ? item : { ...item, is_read: true, read_at: nowIso }
      ),
    }));

    try {
      const res = await put<NotificationMarkAllReadResponse>(
        "/notifications/read-all"
      );
      set((state) => ({
        isMarkingAll: false,
        unreadCount: res?.unread_count ?? 0,
        lastFetchedUnreadAt: Date.now(),
        syncVersion: state.syncVersion + 1,
      }));
      toastSuccess("Semua notifikasi ditandai sudah dibaca");
      return true;
    } catch (err) {
      set({
        isMarkingAll: false,
        recentItems: prevRecent,
        unreadCount: prevUnread,
      });
      toastError(
        getFriendlyErrorMessage(err, {
          context: "notification",
          fallback: "Gagal menandai semua notifikasi sudah dibaca.",
        })
      );
      return false;
    }
  },

  deleteNotification: async (id) => {
    const prevRecent = getState().recentItems;
    const prevUnread = getState().unreadCount;
    const target = prevRecent.find((item) => item.id === id);

    set((state) => ({
      mutatingIds: { ...state.mutatingIds, [id]: true },
      recentItems: state.recentItems.filter((item) => item.id !== id),
      unreadCount:
        target && !target.is_read
          ? Math.max(0, state.unreadCount - 1)
          : state.unreadCount,
    }));

    try {
      await del(`/notifications/${id}`);
      set((state) => {
        const nextMutating = { ...state.mutatingIds };
        delete nextMutating[id];
        return {
          mutatingIds: nextMutating,
          syncVersion: state.syncVersion + 1,
        };
      });
      void getState().fetchUnreadCount();
      return true;
    } catch (err) {
      set((state) => {
        const nextMutating = { ...state.mutatingIds };
        delete nextMutating[id];
        return {
          mutatingIds: nextMutating,
          recentItems: prevRecent,
          unreadCount: prevUnread,
        };
      });
      toastError(
        getFriendlyErrorMessage(err, {
          context: "notification",
          fallback: "Gagal menghapus notifikasi.",
        })
      );
      return false;
    }
  },

  respondInvitation: async (item, action) => {
    const token = item.metadata?.invitation_token;
    if (!token || typeof token !== "string") {
      toastError("Token undangan tidak ditemukan atau sudah tidak berlaku.");
      return { ok: false };
    }

    set((state) => ({
      mutatingIds: { ...state.mutatingIds, [item.id]: true },
    }));

    try {
      if (action === "accept") {
        await post("/invitations/accept", {
          token,
          group_id: item.group_id || undefined,
        });
        toastSuccess("Berhasil bergabung dengan grup");
      } else {
        await post("/invitations/decline", { token });
        toastSuccess("Undangan grup ditolak");
      }

      const nowIso = new Date().toISOString();
      const nextStatus = action === "accept" ? "accepted" : "declined";

      set((state) => {
        const nextMutating = { ...state.mutatingIds };
        delete nextMutating[item.id];
        const wasUnread = !item.is_read;
        return {
          mutatingIds: nextMutating,
          unreadCount: wasUnread
            ? Math.max(0, state.unreadCount - 1)
            : state.unreadCount,
          recentItems: state.recentItems.map((n) => {
            if (n.id !== item.id) return n;
            const nextMeta = { ...(n.metadata ?? {}), invitation_status: nextStatus as "accepted" | "declined" };
            delete nextMeta.invitation_token;
            return {
              ...n,
              is_read: true,
              read_at: n.read_at ?? nowIso,
              metadata: nextMeta,
            };
          }),
          syncVersion: state.syncVersion + 1,
        };
      });

      void getState().fetchUnreadCount();
      return { ok: true, groupId: item.group_id };
    } catch (err) {
      set((state) => {
        const nextMutating = { ...state.mutatingIds };
        delete nextMutating[item.id];
        return { mutatingIds: nextMutating };
      });
      toastError(
        getFriendlyErrorMessage(err, {
          context: "invitation",
          fallback:
            action === "accept"
              ? "Gagal menerima undangan. Silakan coba lagi."
              : "Gagal menolak undangan. Silakan coba lagi.",
        })
      );
      // Refresh in case invitation was already accepted/revoked/expired elsewhere
      void getState().fetchRecent();
      return { ok: false };
    }
  },

  bumpSyncVersion: () =>
    set((state) => ({ syncVersion: state.syncVersion + 1 })),

  reset: () => set({ ...initialState }),
}));
