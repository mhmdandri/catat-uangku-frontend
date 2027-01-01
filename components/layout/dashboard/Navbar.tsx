"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRightLeft,
  CheckCheck,
  Eye,
  EyeOff,
  Link2,
  LucideIcon,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Skeleton } from "../../ui/skeleton";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { useToggleStore } from "@/store/useToggleStore";
import { useModalStore } from "@/store/useModalStore";
import { useGroupHeaderStore } from "@/store/useGroupHeaderStore";
import { useNotificationStore } from "@/store/useNotificationStore";
import { ProfileDropdown } from "@/components/profile/ProfileDropdown";
import { NotificationBellPopover } from "@/components/notifications/NotificationBellPopover";
import { NataHeaderBuddy } from "@/components/buddy/NataHeaderBuddy";
import { AuthMeResponse } from "@/lib/types/auth";
import { toastInfo } from "@/lib/toast";

interface NavbarProps {
  userData: AuthMeResponse | null;
  isLoading?: boolean;
  onLogout?: () => void;
  isLoggingOut?: boolean;
}

type ActionVariant = "primary" | "outline" | "danger";

type ActionConfig = {
  id: string;
  label: string;
  icon: LucideIcon;
  variant?: ActionVariant;
  mobileVisible?: boolean;
  compactOnLg?: boolean;
  disabled?: boolean;
};

type PageConfig = {
  title: string;
  description?: string;
  actions?: ActionConfig[];
};

const PAGE_CONFIG: Record<string, PageConfig> = {
  "/dashboard": {
    title: "Dashboard",
    actions: [
      {
        id: "add-transaction",
        label: "Tambah Transaksi",
        icon: Plus,
        variant: "primary",
      },
    ],
  },
  "/dashboard/assistant": {
    title: "Nata AI",
    description: "Tanya arus kas atau buat draf transaksi bareng Nata",
  },
  "/dashboard/split-bills": {
    title: "Split Bill",
    description: "Bagi tagihan rata atau per item bareng teman",
  },
  "/dashboard/transactions": {
    title: "Transaksi",
    description: "Kelola dan pantau semua transaksi keuanganmu",
    actions: [
      {
        id: "transfer",
        label: "Transfer",
        icon: ArrowRightLeft,
        variant: "outline",
      },
      {
        id: "add-transaction",
        label: "Tambah Transaksi",
        icon: Plus,
        variant: "primary",
      },
    ],
  },
  "/dashboard/accounts": {
    title: "Rekening",
    description: "Atur dan kelola semua rekening yang kamu miliki",
    actions: [
      {
        id: "hide-balance",
        label: "Sembunyikan Saldo",
        icon: Eye,
        variant: "outline",
        mobileVisible: true,
      },
      {
        id: "add-account",
        label: "Tambah Rekening",
        icon: Plus,
        variant: "primary",
      },
    ],
  },
  "/dashboard/groups": {
    title: "Grup",
    description: "Kelola grup dan aktivitas keuangan bersama",
    actions: [
      {
        id: "join-group",
        label: "Gabung via Kode",
        icon: Link2,
        variant: "outline",
        mobileVisible: true,
      },
      {
        id: "add-group",
        label: "Buat Grup Baru",
        icon: Plus,
        variant: "primary",
      },
    ],
  },
  "/dashboard/profile": {
    title: "Profil Saya",
    description: "Kelola informasi profil dan pengaturan akunmu",
  },
  "/dashboard/reports": {
    title: "Laporan Keuangan",
    description: "Ringkasan pemasukan, pengeluaran, dan arus kas pribadi maupun grup",
  },
  "/dashboard/notifications": {
    title: "Notifikasi",
    description: "Lihat dan kelola notifikasi akunmu",
    actions: [
      {
        id: "mark-all-read",
        label: "Tandai semua dibaca",
        icon: CheckCheck,
        variant: "outline",
        mobileVisible: true,
      },
    ],
  },
};

const variantClass: Record<ActionVariant, string> = {
  primary:
    "bg-emerald-600 text-white hover:bg-emerald-700 border border-transparent",
  outline:
    "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 dark:bg-transparent dark:text-zinc-100 dark:border-zinc-700 dark:hover:bg-white/5",
  danger:
    "bg-red-600 text-white hover:bg-red-700 border border-transparent dark:bg-red-500 dark:hover:bg-red-600",
};

export function Navbar({
  userData,
  isLoading,
  onLogout,
  isLoggingOut,
}: NavbarProps) {
  const { openModal } = useModalStore();
  const groupHeader = useGroupHeaderStore((state) => state.groupHeader);
  const groupHeaderError = useGroupHeaderStore((state) => state.hasError);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const isMarkingAll = useNotificationStore((state) => state.isMarkingAll);
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);
  const showBalances = useToggleStore(
    (state) => state.toggles.balanceVisibility
  );
  const toggle = useToggleStore((state) => state.toggle);
  const pathname = usePathname();
  const router = useRouter();

  const toggleShowBalances = () => toggle("balanceVisibility");

  const initial = userData?.userProfile.firstName || userData?.data.name || "?";
  const isGroupDetailRoute = pathname.startsWith("/dashboard/groups/");
  const activeGroupId = isGroupDetailRoute
    ? pathname.slice("/dashboard/groups/".length).split("/")[0]
    : null;
  const activeGroupHeader =
    isGroupDetailRoute &&
    activeGroupId &&
    groupHeader?.groupId === activeGroupId
      ? groupHeader
      : null;
  const isGroupHeaderLoading =
    isGroupDetailRoute && !activeGroupHeader && !groupHeaderError;

  const pageConfig: PageConfig =
    PAGE_CONFIG[pathname] ??
    (isGroupDetailRoute
      ? {
          title: activeGroupHeader?.name ?? "Detail Grup",
          description: "Kelola transaksi, rekening, dan anggota grup",
          actions: [
            ...(activeGroupHeader?.onEditGroup
              ? [
                  {
                    id: "edit-group",
                    label: "Edit Grup",
                    icon: Pencil,
                    variant: "outline" as const,
                    compactOnLg: true,
                  },
                ]
              : []),
            ...(activeGroupHeader?.onDeleteGroup
              ? [
                  {
                    id: "delete-group",
                    label: "Hapus Grup",
                    icon: Trash2,
                    variant: "danger" as const,
                    compactOnLg: true,
                  },
                ]
              : []),
            {
              id: "transfer",
              label: "Transfer",
              icon: ArrowRightLeft,
              variant: "outline",
            },
            {
              id: "add-transaction",
              label: "Tambah Transaksi",
              icon: Plus,
              variant: "primary",
            },
          ],
        }
      : {
          title: "Dashboard",
          description: userData
            ? `Selamat datang kembali, ${initial}!`
            : "Kelola keuanganmu dengan lebih mudah",
        });

  const actions = pageConfig.actions?.map((action) => {
    if (pathname === "/dashboard/accounts" && action.id === "hide-balance") {
      return {
        ...action,
        label: showBalances ? "Sembunyikan Saldo" : "Tampilkan Saldo",
        icon: showBalances ? EyeOff : Eye,
      };
    }
    if (pathname === "/dashboard/notifications" && action.id === "mark-all-read") {
      return {
        ...action,
        disabled: unreadCount === 0 || isMarkingAll,
      };
    }
    return action;
  });

  const config: PageConfig = {
    ...pageConfig,
    actions,
  };
  const hasMobileActions = Boolean(
    config.actions?.some((action) => action.mobileVisible),
  );

  const handleActionClick = (actionId: string) => {
    switch (actionId) {
      case "add-transaction":
        openModal("transaction");
        break;
      case "transfer":
        openModal("transfer");
        break;
      case "add-account":
        openModal("account");
        break;
      case "hide-balance":
        toggleShowBalances();
        break;
      case "add-group":
        openModal("group");
        break;
      case "join-group":
        openModal("joinGroup");
        break;
      case "edit-group":
        activeGroupHeader?.onEditGroup?.();
        break;
      case "delete-group":
        activeGroupHeader?.onDeleteGroup?.();
        break;
      case "edit-profile":
        router.push("/dashboard/profile?edit=true");
        break;
      case "profile-settings":
        router.push("/dashboard/profile");
        break;
      case "add-goal":
        toastInfo("Fitur Goals belum tersedia");
        break;
      case "mark-all-read":
        void markAllAsRead();
        break;
      default:
        toastInfo("Aksi belum tersedia");
    }
  };

  const showNataBuddy =
    pathname === "/dashboard" || pathname === "/dashboard/transactions";

  return (
    <>
      <header className="relative z-40 shrink-0 border-b border-border bg-card px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          <div className="min-w-0 flex-1">
            {isGroupHeaderLoading ? (
              <Skeleton className="h-6 sm:h-7 w-40 sm:w-52" />
            ) : (
              <h1 className="truncate text-lg sm:text-2xl text-foreground">
                {config.title}
              </h1>
            )}
            {isLoading || !userData || isGroupHeaderLoading ? (
              <Skeleton className="h-4 mt-2 w-40 sm:w-48" />
            ) : activeGroupHeader ? (
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                {activeGroupHeader.type && (
                  <Badge variant="outline" className="text-[11px] font-normal">
                    {activeGroupHeader.type}
                  </Badge>
                )}
                {activeGroupHeader.role && (
                  <Badge
                    variant="secondary"
                    className="capitalize text-[11px] font-normal"
                  >
                    {activeGroupHeader.role}
                  </Badge>
                )}
              </div>
            ) : config.description ? (
              <p className="mt-1 line-clamp-2 text-xs sm:text-sm text-muted-foreground">
                {config.description}
              </p>
            ) : userData ? (
              <p className="mt-1 line-clamp-2 text-xs sm:text-sm text-muted-foreground">
                {`Selamat datang kembali, ${initial}!`}
              </p>
            ) : null}
          </div>
          {showNataBuddy && !isLoading && userData && (
            <div className="hidden shrink-0 items-center justify-center px-2 lg:flex lg:absolute lg:left-1/2 lg:-translate-x-1/2">
              <NataHeaderBuddy />
            </div>
          )}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {config.actions && config.actions.length > 0 && (
              <div
                className={`${
                  hasMobileActions ? "flex" : "hidden lg:flex"
                } shrink-0 items-center gap-1.5 sm:gap-2`}
              >
                {config.actions.map((action) => (
                  <Button
                    key={action.id}
                    onClick={() => handleActionClick(action.id)}
                    disabled={action.disabled}
                    data-guide-target={
                      action.id === "add-transaction"
                        ? "add-transaction-action"
                        : action.id === "transfer"
                          ? "transfer-action"
                          : action.id === "add-account"
                            ? "add-account-action"
                            : action.id === "add-group"
                              ? "add-group-action"
                              : undefined
                    }
                    aria-label={action.label}
                    title={action.label}
                    className={`${
                      action.mobileVisible
                        ? "inline-flex"
                        : "hidden lg:inline-flex"
                    } items-center justify-center gap-1.5 rounded-full transition ${
                      variantClass[action.variant ?? "primary"]
                    } ${
                      action.compactOnLg
                        ? "h-9 w-9 sm:h-10 sm:w-10 p-0 xl:w-auto xl:px-3.5 xl:py-2"
                        : "h-9 w-9 sm:h-10 sm:w-10 p-0 md:w-auto md:px-3.5 md:py-2 lg:px-4"
                    }`}
                  >
                    <action.icon className="h-4 w-4 shrink-0" />
                    <span
                      className={
                        action.compactOnLg
                          ? "hidden xl:inline"
                          : "hidden md:inline"
                      }
                    >
                      {action.label}
                    </span>
                  </Button>
                ))}
              </div>
            )}
            {isLoading || !userData ? (
              <Skeleton className="size-9 sm:size-10 shrink-0 rounded-full" />
            ) : (
              <NotificationBellPopover />
            )}
            <div className="flex shrink-0 items-center lg:hidden">
              {isLoading || !userData ? (
                <Skeleton className="size-9 sm:size-10 shrink-0 rounded-full" />
              ) : (
                <ProfileDropdown
                  user={userData}
                  onLogout={onLogout}
                  align="end"
                  variant="icon"
                  isLoggingOut={isLoggingOut}
                />
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
