"use client";

import { useState } from "react";
import { Check, LoaderIcon, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatRelativeNotificationTime,
  getInvitationStatusBadge,
  getNotificationVisual,
  isActionableInvitationNotification,
} from "@/lib/notificationHelpers";
import type { NotificationItem as NotificationRecord } from "@/lib/types/notification";

type NotificationItemProps = {
  item: NotificationRecord;
  variant?: "compact" | "full";
  isBusy?: boolean;
  onSelect?: (item: NotificationRecord) => void;
  onMarkRead?: (item: NotificationRecord) => void;
  onDelete?: (item: NotificationRecord) => void;
  onRespondInvitation?: (
    item: NotificationRecord,
    action: "accept" | "decline"
  ) => Promise<void> | void;
};

export function NotificationItem({
  item,
  variant = "compact",
  isBusy = false,
  onSelect,
  onMarkRead,
  onDelete,
  onRespondInvitation,
}: NotificationItemProps) {
  const [activeInviteAction, setActiveInviteAction] = useState<
    "accept" | "decline" | null
  >(null);

  const visual = getNotificationVisual(item);
  const Icon = visual.icon;
  const relativeTime = formatRelativeNotificationTime(item.created_at);
  const showInviteActions = isActionableInvitationNotification(item);
  const inviteStatusBadge =
    item.type === "group_invitation" && !showInviteActions
      ? getInvitationStatusBadge(item.metadata?.invitation_status)
      : null;

  const isCompact = variant === "compact";

  const handleInviteAction = async (
    e: React.MouseEvent,
    action: "accept" | "decline"
  ) => {
    e.stopPropagation();
    if (isBusy || !onRespondInvitation) return;
    setActiveInviteAction(action);
    try {
      await onRespondInvitation(item, action);
    } finally {
      setActiveInviteAction(null);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => {
        if (!isBusy) onSelect?.(item);
      }}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !isBusy) {
          e.preventDefault();
          onSelect?.(item);
        }
      }}
      className={cn(
        "group relative flex w-full items-start gap-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 cursor-pointer",
        isCompact ? "px-3.5 py-3" : "px-4 py-3.5 sm:px-6 sm:py-4",
        !item.is_read
          ? isCompact
            ? "bg-emerald-50/50 hover:bg-emerald-50/80 dark:bg-emerald-950/25 dark:hover:bg-emerald-950/40"
            : "bg-emerald-50/40 hover:bg-emerald-50/70 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/35"
          : isCompact
          ? "bg-card hover:bg-accent/50"
          : "bg-card hover:bg-accent/40",
        isBusy && "opacity-75"
      )}
    >
      <div
        className={cn(
          "mt-0.5 flex shrink-0 items-center justify-center rounded-full",
          isCompact ? "h-8 w-8" : "h-9 w-9 sm:h-10 sm:w-10",
          visual.iconBgClass
        )}
      >
        <Icon className={cn("h-4 w-4", visual.iconColorClass)} />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            {!item.is_read && (
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                aria-label="Belum dibaca"
              />
            )}
            <p
              className={cn(
                "truncate text-sm text-foreground",
                !item.is_read ? "font-semibold" : "font-medium"
              )}
            >
              {item.title}
            </p>
          </div>
          {relativeTime && (
            <span
              className={cn(
                "shrink-0 text-[11px] text-muted-foreground tabular-nums",
                !isCompact && "md:hidden"
              )}
            >
              {relativeTime}
            </span>
          )}
        </div>

        <p
          className={cn(
            "text-xs leading-relaxed text-muted-foreground break-words",
            isCompact ? "line-clamp-2" : "sm:text-sm"
          )}
        >
          {item.message}
        </p>

        {inviteStatusBadge && (
          <div className="pt-1">
            <Badge
              variant="outline"
              className={cn("text-[11px] font-medium", inviteStatusBadge.className)}
            >
              {inviteStatusBadge.label}
            </Badge>
          </div>
        )}

        {showInviteActions && onRespondInvitation && (
          <div className="flex flex-wrap items-center gap-2 pt-1.5">
            <Button
              type="button"
              size="sm"
              disabled={isBusy}
              onClick={(e) => void handleInviteAction(e, "accept")}
              className="h-7 bg-emerald-600 px-2.5 text-xs text-white hover:bg-emerald-700"
            >
              {activeInviteAction === "accept" ? (
                <LoaderIcon className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              Terima
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={(e) => void handleInviteAction(e, "decline")}
              className="h-7 px-2.5 text-xs"
            >
              {activeInviteAction === "decline" ? (
                <LoaderIcon className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <X className="h-3.5 w-3.5" />
              )}
              Tolak
            </Button>
          </div>
        )}

        {!isCompact && (onMarkRead || onDelete) && (
          <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1 md:hidden">
            {!item.is_read && onMarkRead && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isBusy}
                onClick={(e) => {
                  e.stopPropagation();
                  onMarkRead(item);
                }}
                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                <Check className="h-3.5 w-3.5" />
                Tandai dibaca
              </Button>
            )}
            {onDelete && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={isBusy}
                aria-label="Hapus notifikasi"
                title="Hapus notifikasi"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(item);
                }}
                className="h-7 px-2 text-xs text-muted-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Hapus</span>
              </Button>
            )}
          </div>
        )}
      </div>

      {!isCompact && (relativeTime || onMarkRead || onDelete) && (
        <div className="hidden shrink-0 flex-col items-end justify-between gap-2 self-stretch md:flex">
          {relativeTime ? (
            <span className="text-xs text-muted-foreground tabular-nums">
              {relativeTime}
            </span>
          ) : (
            <span />
          )}

          {(onMarkRead || onDelete) && (
            <div className="flex items-center gap-1">
              {!item.is_read && onMarkRead && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={isBusy}
                  onClick={(e) => {
                    e.stopPropagation();
                    onMarkRead(item);
                  }}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  <Check className="h-3.5 w-3.5" />
                  Tandai dibaca
                </Button>
              )}
              {onDelete && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={isBusy}
                  aria-label="Hapus notifikasi"
                  title="Hapus notifikasi"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item);
                  }}
                  className="h-7 px-2 text-xs text-muted-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
