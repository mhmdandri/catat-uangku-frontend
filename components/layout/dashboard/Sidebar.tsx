"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ArrowUpDown,
  BarChart3,
  CreditCard,
  Bell,
  Users,
  Sparkles,
  ReceiptText,
} from "lucide-react";
import clsx from "clsx";
import { Skeleton } from "../../ui/skeleton";
import { BrandLogo } from "@/components/BrandLogo";
import { ProfileDropdown } from "@/components/profile/ProfileDropdown";
import { AuthMeResponse } from "@/lib/types/auth";
import { useNotificationStore } from "@/store/useNotificationStore";
import { formatUnreadBadge } from "@/lib/notificationHelpers";
interface SidebarProps {
  userData: AuthMeResponse | null;
  onLogout?: () => void;
  isLoading?: boolean;
  isLoggingOut?: boolean;
}

export function Sidebar({
  userData,
  onLogout,
  isLoading,
  isLoggingOut,
}: SidebarProps) {
  const pathname = usePathname();
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const navItems = [
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      href: "/dashboard/transactions",
      label: "Transaksi",
      icon: ArrowUpDown,
    },
    {
      href: "/dashboard/reports",
      label: "Laporan",
      icon: BarChart3,
    },
    {
      href: "/dashboard/accounts",
      label: "Rekening",
      icon: CreditCard,
    },
    {
      href: "/dashboard/groups",
      label: "Grup",
      icon: Users,
    },
    {
      href: "/dashboard/split-bills",
      label: "Split Bill",
      icon: ReceiptText,
    },
    {
      href: "/dashboard/notifications",
      label: "Notifikasi",
      icon: Bell,
    },
    {
      href: "/dashboard/assistant",
      label: "Nata AI",
      icon: Sparkles,
    },
  ];
  return (
    <aside className="hidden w-64 border-r border-b border-border bg-card lg:block text-foreground">
      <div className="flex h-full flex-col">
        <div className="border-b border-border px-6 py-5">
          <Link href="/dashboard" className="inline-flex items-center">
            <BrandLogo size="md" priority />
          </Link>
        </div>
        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                data-guide-target={
                  item.href === "/dashboard/reports"
                    ? "nav-reports"
                    : item.href === "/dashboard/transactions"
                      ? "nav-transactions"
                      : item.href === "/dashboard/accounts"
                        ? "nav-accounts"
                        : item.href === "/dashboard/groups"
                          ? "nav-groups"
                          : item.href === "/dashboard/split-bills"
                            ? "nav-split-bills"
                            : item.href === "/dashboard/assistant"
                              ? "nav-assistant"
                              : undefined
                }
                className={clsx(
                  "flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm transition",
                  isActive
                    ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "text-gray-600 hover:bg-gray-50 dark:text-zinc-300 dark:hover:bg-white/5"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
                {item.href === "/dashboard/notifications" && unreadCount > 0 && (
                  <span
                    aria-label={`${unreadCount} notifikasi belum dibaca`}
                    className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-semibold leading-none text-white tabular-nums"
                  >
                    {formatUnreadBadge(unreadCount)}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        {isLoading || !userData ? (
          <div className="border-t border-border p-4">
            <div className="flex items-center gap-3 rounded-lg bg-gray-50 dark:bg-white/5 p-3">
              <div className="rounded-full">
                <Skeleton className="h-10 w-10 rounded-full" />
              </div>
              <div className="flex flex-col gap-2 flex-1">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-40" />
              </div>
            </div>
          </div>
        ) : (
          <div className="border-t border-border p-4">
            <ProfileDropdown
              user={userData}
              onLogout={onLogout}
              variant="full"
              isLoggingOut={isLoggingOut}
            />
          </div>
        )}
      </div>
    </aside>
  );
}
