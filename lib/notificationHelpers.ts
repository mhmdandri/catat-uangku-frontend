import { formatDistanceToNow } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
  ArrowDownLeft,
  ArrowRightLeft,
  ArrowUpRight,
  Bell,
  FolderX,
  Mail,
  Pencil,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  UserX,
  type LucideIcon,
} from "lucide-react";
import type {
  InvitationEffectiveStatus,
  NotificationItem,
} from "@/lib/types/notification";

export type NotificationVisual = {
  icon: LucideIcon;
  iconBgClass: string;
  iconColorClass: string;
};

export function getNotificationVisual(
  item: NotificationItem
): NotificationVisual {
  switch (item.type) {
    case "group_invitation":
      return {
        icon: Mail,
        iconBgClass: "bg-emerald-500/15 dark:bg-emerald-500/20",
        iconColorClass: "text-emerald-600 dark:text-emerald-400",
      };
    case "invitation_accepted":
      return {
        icon: UserCheck,
        iconBgClass: "bg-emerald-500/15 dark:bg-emerald-500/20",
        iconColorClass: "text-emerald-600 dark:text-emerald-400",
      };
    case "invitation_declined":
      return {
        icon: UserX,
        iconBgClass: "bg-amber-500/15 dark:bg-amber-500/20",
        iconColorClass: "text-amber-600 dark:text-amber-400",
      };
    case "group_member_joined":
      return {
        icon: UserPlus,
        iconBgClass: "bg-sky-500/15 dark:bg-sky-500/20",
        iconColorClass: "text-sky-600 dark:text-sky-400",
      };
    case "group_transaction_created": {
      if (item.metadata?.is_transfer) {
        return {
          icon: ArrowRightLeft,
          iconBgClass: "bg-indigo-500/15 dark:bg-indigo-500/20",
          iconColorClass: "text-indigo-600 dark:text-indigo-400",
        };
      }
      if (item.metadata?.transaction_type === "income") {
        return {
          icon: ArrowDownLeft,
          iconBgClass: "bg-emerald-500/15 dark:bg-emerald-500/20",
          iconColorClass: "text-emerald-600 dark:text-emerald-400",
        };
      }
      return {
        icon: ArrowUpRight,
        iconBgClass: "bg-rose-500/15 dark:bg-rose-500/20",
        iconColorClass: "text-rose-600 dark:text-rose-400",
      };
    }
    case "group_transaction_updated":
      return {
        icon: Pencil,
        iconBgClass: "bg-blue-500/15 dark:bg-blue-500/20",
        iconColorClass: "text-blue-600 dark:text-blue-400",
      };
    case "group_transaction_deleted":
      return {
        icon: Trash2,
        iconBgClass: "bg-rose-500/15 dark:bg-rose-500/20",
        iconColorClass: "text-rose-600 dark:text-rose-400",
      };
    case "group_member_removed":
      return {
        icon: UserMinus,
        iconBgClass: "bg-red-500/15 dark:bg-red-500/20",
        iconColorClass: "text-red-600 dark:text-red-400",
      };
    case "group_deleted":
      return {
        icon: FolderX,
        iconBgClass: "bg-red-500/15 dark:bg-red-500/20",
        iconColorClass: "text-red-600 dark:text-red-400",
      };
    default:
      return {
        icon: Bell,
        iconBgClass: "bg-muted",
        iconColorClass: "text-muted-foreground",
      };
  }
}

export function formatRelativeNotificationTime(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  try {
    return formatDistanceToNow(parsed, {
      addSuffix: true,
      locale: idLocale,
    });
  } catch {
    return "";
  }
}

export function getNotificationHref(item: NotificationItem): string | null {
  switch (item.type) {
    case "group_invitation": {
      const status = item.metadata?.invitation_status;
      if (status === "accepted" && item.group_id) {
        return `/dashboard/groups/${item.group_id}`;
      }
      return "/dashboard/groups";
    }
    case "invitation_accepted":
    case "invitation_declined":
    case "group_member_joined":
    case "group_transaction_created":
    case "group_transaction_updated":
    case "group_transaction_deleted":
      return item.group_id
        ? `/dashboard/groups/${item.group_id}`
        : "/dashboard/groups";
    case "group_member_removed":
    case "group_deleted":
      // User no longer has access or group no longer exists — avoid 403/404 page
      return "/dashboard/groups";
    default:
      return null;
  }
}

export function isActionableInvitationNotification(
  item: NotificationItem
): boolean {
  if (item.type !== "group_invitation") return false;
  const status = item.metadata?.invitation_status;
  const token = item.metadata?.invitation_token;
  return status === "pending" && typeof token === "string" && token.trim() !== "";
}

export function getInvitationStatusBadge(
  status?: InvitationEffectiveStatus
): { label: string; className: string } | null {
  switch (status) {
    case "accepted":
      return {
        label: "Diterima",
        className:
          "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300",
      };
    case "declined":
      return {
        label: "Ditolak",
        className:
          "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300",
      };
    case "revoked":
      return {
        label: "Dibatalkan",
        className:
          "border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
      };
    case "expired":
      return {
        label: "Kedaluwarsa",
        className:
          "border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
      };
    case "deleted":
      return {
        label: "Grup Dihapus",
        className:
          "border-red-200 bg-red-50 text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300",
      };
    default:
      return null;
  }
}

export function formatUnreadBadge(count: number): string {
  if (count > 99) return "99+";
  return String(Math.max(0, count));
}
