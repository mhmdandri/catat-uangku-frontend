"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import {
  LayoutDashboard,
  ArrowUpDown,
  BarChart3,
  CreditCard,
  Users,
  Sparkles,
} from "lucide-react";
const TABS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/dashboard/transactions", label: "Transaksi", icon: ArrowUpDown },
  { href: "/dashboard/accounts", label: "Rekening", icon: CreditCard },
  { href: "/dashboard/reports", label: "Laporan", icon: BarChart3 },
  { href: "/dashboard/groups", label: "Grup", icon: Users },
  { href: "/dashboard/assistant", label: "Nata AI", icon: Sparkles },
] as const;

export function BottomTabs() {
  const pathname = usePathname();
  return (
    <nav
      className="lg:hidden fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 dark:bg-zinc-950/95 backdrop-blur pb-[max(0.75rem,calc(env(safe-area-inset-bottom)+0.5rem))]"
      aria-label="Bottom Navigation"
    >
      <div className="mx-auto grid max-w-md grid-cols-6">
        {TABS.map((tab) => {
          const isActive =
            pathname === tab.href ||
            (tab.href !== "/dashboard" && pathname.startsWith(tab.href));
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={clsx(
                "flex flex-col items-center justify-center gap-1 pt-2.5 pb-1.5 text-[11px] transition",
                isActive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-gray-500 dark:text-zinc-400"
              )}
            >
              <Icon
                className={clsx(
                  "h-5 w-5",
                  isActive ? "text-emerald-600 dark:text-emerald-400" : ""
                )}
              />
              <span className="leading-none">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
