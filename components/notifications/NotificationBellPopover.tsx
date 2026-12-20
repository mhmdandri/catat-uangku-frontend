"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, LoaderIcon } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotificationStore } from "@/store/useNotificationStore";
import {
  formatUnreadBadge,
  getNotificationHref,
} from "@/lib/notificationHelpers";
import type { NotificationItem as NotificationRecord } from "@/lib/types/notification";
import { NotificationItem } from "./NotificationItem";

export function NotificationBellPopover() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const recentItems = useNotificationStore((state) => state.recentItems);
  const isLoadingRecent = useNotificationStore((state) => state.isLoadingRecent);
  const hasLoadedRecent = useNotificationStore((state) => state.hasLoadedRecent);
  const isMarkingAll = useNotificationStore((state) => state.isMarkingAll);
  const mutatingIds = useNotificationStore((state) => state.mutatingIds);
  const fetchRecent = useNotificationStore((state) => state.fetchRecent);
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);
  const respondInvitation = useNotificationStore(
    (state) => state.respondInvitation
  );

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (nextOpen) {
      void fetchRecent(8);
    }
  };

  const handleSelectItem = (item: NotificationRecord) => {
    if (!item.is_read) {
      void markAsRead(item.id, { silent: true });
    }
    const href = getNotificationHref(item);
    setOpen(false);
    if (href) {
      router.push(href);
    }
  };

  const handleRespondInvitation = async (
    item: NotificationRecord,
    action: "accept" | "decline"
  ) => {
    const res = await respondInvitation(item, action);
    if (res.ok && action === "accept" && res.groupId) {
      setOpen(false);
      router.push(`/dashboard/groups/${res.groupId}`);
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={
            unreadCount > 0
              ? `Notifikasi (${unreadCount} belum dibaca)`
              : "Notifikasi"
          }
          title="Notifikasi"
          className="relative h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-full border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-zinc-700 dark:bg-transparent dark:text-zinc-100 dark:hover:bg-white/5"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-card tabular-nums"
            >
              {formatUnreadBadge(unreadCount)}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={16}
        className="z-[60] w-[calc(100vw-2rem)] sm:w-96 overflow-hidden rounded-xl border border-border bg-card p-0 text-foreground shadow-lg"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border px-3.5 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-semibold text-foreground">Notifikasi</h2>
            {unreadCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500/15 px-1.5 text-[11px] font-semibold text-red-600 dark:bg-red-500/20 dark:text-red-400 tabular-nums">
                {formatUnreadBadge(unreadCount)}
              </span>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={unreadCount === 0 || isMarkingAll}
            onClick={() => void markAllAsRead()}
            className="h-7 px-2 text-xs text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-emerald-400 dark:hover:bg-emerald-950/40 disabled:opacity-50"
          >
            {isMarkingAll ? (
              <LoaderIcon className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCheck className="h-3.5 w-3.5" />
            )}
            <span>Tandai semua dibaca</span>
          </Button>
        </div>

        <div className="max-h-[min(24rem,calc(100dvh-10rem))] overflow-y-auto divide-y divide-border/70">
          {isLoadingRecent && !hasLoadedRecent ? (
            <div className="space-y-3 p-3.5">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-3/4" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                <Bell className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">
                Belum ada notifikasi
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Aktivitas grup dan undangan terbaru akan muncul di sini.
              </p>
            </div>
          ) : (
            recentItems.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                variant="compact"
                isBusy={Boolean(mutatingIds[item.id])}
                onSelect={handleSelectItem}
                onRespondInvitation={handleRespondInvitation}
              />
            ))
          )}
        </div>

        <div className="border-t border-border bg-muted/30 p-2">
          <Link
            href="/dashboard/notifications"
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-center rounded-lg py-2 text-xs font-medium text-emerald-600 transition hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
          >
            Lihat semua notifikasi
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
