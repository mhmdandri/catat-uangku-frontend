"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCircle2, RefreshCw } from "lucide-react";
import { get } from "@/lib/axios";
import { toastError, toastSuccess } from "@/lib/toast";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import { useNotificationStore } from "@/store/useNotificationStore";
import {
  formatUnreadBadge,
  getNotificationHref,
} from "@/lib/notificationHelpers";
import type {
  NotificationItem as NotificationRecord,
  NotificationListResponse,
  NotificationPagination,
} from "@/lib/types/notification";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CompactPagination } from "@/components/ui/CompactPagination";
import { NotificationItem } from "./NotificationItem";

const PAGE_LIMIT = 15;

type FilterTab = "all" | "unread";

export function NotificationsSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <Card className="py-3.5 shadow-sm sm:py-4">
        <CardContent className="flex items-center justify-between gap-3 px-4 sm:px-6">
          <Skeleton className="h-9 w-56 rounded-lg" />
          <Skeleton className="h-9 w-9 rounded-lg" />
        </CardContent>
      </Card>
      <Card className="gap-0 overflow-hidden py-0 shadow-sm">
        <div className="divide-y divide-border">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-start gap-3 px-4 py-3.5 sm:px-6 sm:py-4"
            >
              <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-3.5 w-full max-w-2xl" />
                <Skeleton className="h-3.5 w-2/3 max-w-md" />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function NotificationsPage() {
  const router = useRouter();

  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const mutatingIds = useNotificationStore((state) => state.mutatingIds);
  const syncVersion = useNotificationStore((state) => state.syncVersion);
  const setUnreadCount = useNotificationStore((state) => state.setUnreadCount);
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const deleteNotification = useNotificationStore(
    (state) => state.deleteNotification
  );
  const respondInvitation = useNotificationStore(
    (state) => state.respondInvitation
  );

  const [filter, setFilter] = useState<FilterTab>("all");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [pagination, setPagination] = useState<NotificationPagination>({
    page: 1,
    limit: PAGE_LIMIT,
    total_items: 0,
    total_pages: 0,
  });
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchList = useCallback(
    async (targetFilter: FilterTab, targetPage: number, silent = false) => {
      if (!silent) {
        setIsRefreshing(true);
      }
      try {
        const unreadQuery = targetFilter === "unread" ? "&unread_only=true" : "";
        const res = await get<NotificationListResponse>(
          `/notifications?page=${targetPage}&limit=${PAGE_LIMIT}${unreadQuery}`
        );
        const list = res?.data ?? [];
        const nextPagination = res?.pagination ?? {
          page: targetPage,
          limit: PAGE_LIMIT,
          total_items: list.length,
          total_pages: list.length > 0 ? 1 : 0,
        };

        // If current page became empty after deleting/reading items on a later page, step back.
        if (list.length === 0 && targetPage > 1 && nextPagination.total_pages > 0) {
          setPage(Math.min(targetPage - 1, nextPagination.total_pages));
          return;
        }

        setItems(list);
        setPagination(nextPagination);
        if (typeof res?.unread_count === "number") {
          setUnreadCount(res.unread_count);
        }
      } catch (err) {
        if (!silent) {
          toastError(
            getFriendlyErrorMessage(err, {
              context: "notification",
              fallback: "Gagal memuat daftar notifikasi.",
            })
          );
        }
      } finally {
        setIsInitialLoading(false);
        setIsRefreshing(false);
      }
    },
    [setUnreadCount]
  );

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void fetchList(filter, page, false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [filter, page, fetchList]);

  useEffect(() => {
    if (syncVersion <= 0) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void fetchList(filter, page, true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [syncVersion, filter, page, fetchList]);

  const handleFilterChange = (nextValue: string) => {
    const nextFilter: FilterTab = nextValue === "unread" ? "unread" : "all";
    setFilter(nextFilter);
    setPage(1);
  };

  const handleSelectItem = (item: NotificationRecord) => {
    if (!item.is_read) {
      void markAsRead(item.id, { silent: true });
    }
    const href = getNotificationHref(item);
    if (href) {
      router.push(href);
    }
  };

  const handleMarkRead = async (item: NotificationRecord) => {
    const ok = await markAsRead(item.id);
    if (ok) {
      const nowIso = new Date().toISOString();
      setItems((prev) =>
        filter === "unread"
          ? prev.filter((n) => n.id !== item.id)
          : prev.map((n) =>
              n.id === item.id ? { ...n, is_read: true, read_at: nowIso } : n
            )
      );
    }
  };

  const handleDelete = async (item: NotificationRecord) => {
    const ok = await deleteNotification(item.id);
    if (ok) {
      toastSuccess("Notifikasi dihapus");
      setItems((prev) => prev.filter((n) => n.id !== item.id));
    }
  };

  const handleRespondInvitation = async (
    item: NotificationRecord,
    action: "accept" | "decline"
  ) => {
    const res = await respondInvitation(item, action);
    if (res.ok) {
      if (action === "accept" && res.groupId) {
        router.push(`/dashboard/groups/${res.groupId}`);
        return;
      }
      void fetchList(filter, page, true);
    }
  };

  if (isInitialLoading) {
    return <NotificationsSkeleton />;
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <Card className="py-3.5 shadow-sm sm:py-4">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6">
          <Tabs value={filter} onValueChange={handleFilterChange}>
            <TabsList>
              <TabsTrigger value="all" className="px-3 sm:px-4">
                Semua
              </TabsTrigger>
              <TabsTrigger value="unread" className="gap-1.5 px-3 sm:px-4">
                <span>Belum Dibaca</span>
                {unreadCount > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white tabular-nums">
                    {formatUnreadBadge(unreadCount)}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-3">
            {pagination.total_items > 0 && (
              <p className="hidden text-xs text-muted-foreground tabular-nums sm:block">
                <strong className="font-medium text-foreground">
                  {pagination.total_items}
                </strong>{" "}
                notifikasi
              </p>
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void fetchList(filter, page, false)}
              disabled={isRefreshing}
              aria-label="Muat ulang notifikasi"
              title="Muat ulang notifikasi"
              className="h-9 w-9 shrink-0"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
              />
            </Button>
          </div>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <Card className="border-dashed py-0 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              {filter === "unread" ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Bell className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <h2 className="text-base font-semibold text-foreground">
              {filter === "unread"
                ? "Semua notifikasi sudah dibaca"
                : "Belum ada notifikasi"}
            </h2>
            <p className="mt-1 max-w-md text-xs sm:text-sm text-muted-foreground">
              {filter === "unread"
                ? "Tidak ada notifikasi yang belum dibaca saat ini."
                : "Undangan grup, anggota baru, serta aktivitas transaksi grup akan tampil di sini."}
            </p>
            {filter === "unread" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => handleFilterChange("all")}
              >
                Lihat Semua Notifikasi
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden py-0 shadow-sm">
          <div className="divide-y divide-border">
            {items.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                variant="full"
                isBusy={Boolean(mutatingIds[item.id])}
                onSelect={handleSelectItem}
                onMarkRead={handleMarkRead}
                onDelete={handleDelete}
                onRespondInvitation={handleRespondInvitation}
              />
            ))}
          </div>

          <CompactPagination
            pagination={pagination}
            itemLabel="notifikasi"
            isDisabled={isRefreshing}
            onPageChange={(nextPage) => setPage(nextPage)}
            className="px-4 py-3 sm:px-6"
          />
        </Card>
      )}
    </div>
  );
}
