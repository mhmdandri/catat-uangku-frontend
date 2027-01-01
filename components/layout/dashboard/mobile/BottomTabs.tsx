"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import {
  LayoutDashboard,
  ArrowUpDown,
  BarChart3,
  CreditCard,
  Users,
  ReceiptText,
  ListChevronsUpDown,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { NataBottomTabBuddy } from "@/components/buddy/NataBottomTabBuddy";

type PrimaryTab = {
  href: string;
  label: string;
  icon: LucideIcon;
  guideTarget?: string;
};

type MoreMenuItem = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  iconBg: string;
  guideTarget: string;
};

const LEFT_TABS: readonly PrimaryTab[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  {
    href: "/dashboard/transactions",
    label: "Transaksi",
    icon: ArrowUpDown,
    guideTarget: "nav-transactions",
  },
];

const RIGHT_TABS: readonly PrimaryTab[] = [
  {
    href: "/dashboard/accounts",
    label: "Rekening",
    icon: CreditCard,
    guideTarget: "nav-accounts",
  },
];

const MORE_MENU_ITEMS: readonly MoreMenuItem[] = [
  {
    href: "/dashboard/reports",
    label: "Laporan",
    description: "Ringkasan pemasukan, pengeluaran, dan arus kas",
    icon: BarChart3,
    iconBg:
      "bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400",
    guideTarget: "nav-reports",
  },
  {
    href: "/dashboard/groups",
    label: "Grup",
    description: "Kelola rekening dan aktivitas keuangan bersama",
    icon: Users,
    iconBg: "bg-sky-500/15 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400",
    guideTarget: "nav-groups",
  },
  {
    href: "/dashboard/split-bills",
    label: "Split Bill",
    description: "Bagi tagihan rata atau per item bareng teman",
    icon: ReceiptText,
    iconBg:
      "bg-amber-500/15 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400",
    guideTarget: "nav-split-bills",
  },
];

export function BottomTabs() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (moreOpen) {
      setMoreOpen(false);
    }
  }

  const isAssistantActive = pathname.startsWith("/dashboard/assistant");
  const isMoreRouteActive = MORE_MENU_ITEMS.some((item) =>
    pathname.startsWith(item.href)
  );
  const isMoreHighlighted = isMoreRouteActive || moreOpen;

  const renderLinkTab = (tab: PrimaryTab) => {
    const isActive =
      pathname === tab.href ||
      (tab.href !== "/dashboard" && pathname.startsWith(tab.href));
    const Icon = tab.icon;

    return (
      <Link
        key={tab.href}
        href={tab.href}
        data-guide-target={tab.guideTarget}
        aria-current={isActive ? "page" : undefined}
        className={clsx(
          "flex flex-col items-center justify-center gap-1 pt-2.5 pb-1 text-[11px] whitespace-nowrap transition",
          isActive
            ? "font-medium text-emerald-600 dark:text-emerald-400"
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
  };

  return (
    <>
      <nav
        className="lg:hidden fixed inset-x-0 bottom-0 z-50 overflow-visible border-t border-border bg-card/95 dark:bg-zinc-950/95 backdrop-blur pb-[max(0.65rem,calc(env(safe-area-inset-bottom)+0.4rem))]"
        aria-label="Bottom Navigation"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-end px-1.5">
          {LEFT_TABS.map(renderLinkTab)}

          <NataBottomTabBuddy
            isActive={isAssistantActive}
            suppressAutoBubble={moreOpen}
          />

          {RIGHT_TABS.map(renderLinkTab)}

          <button
            type="button"
            onClick={() => setMoreOpen((open) => !open)}
            data-guide-target="nav-more"
            aria-expanded={moreOpen}
            aria-haspopup="dialog"
            aria-label="Menu lainnya"
            className={clsx(
              "flex flex-col items-center justify-center gap-1 pt-2.5 pb-1 text-[11px] whitespace-nowrap transition",
              isMoreHighlighted
                ? "font-medium text-emerald-600 dark:text-emerald-400"
                : "text-gray-500 dark:text-zinc-400"
            )}
          >
            <ListChevronsUpDown
              className={clsx(
                "h-5 w-5",
                isMoreHighlighted ? "text-emerald-600 dark:text-emerald-400" : ""
              )}
            />
            <span className="leading-none">Lainnya</span>
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side="bottom"
          className="lg:hidden gap-0 rounded-t-2xl p-0 pb-[max(1.25rem,calc(env(safe-area-inset-bottom)+0.75rem))]"
        >
          <SheetHeader className="border-b border-border px-5 py-4 text-left">
            <SheetTitle className="text-base">Menu Lainnya</SheetTitle>
            <SheetDescription className="text-xs">
              Akses laporan keuangan, grup bersama, dan split bill
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-2 p-4">
            {MORE_MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-guide-target={item.guideTarget}
                  onClick={() => setMoreOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={clsx(
                    "flex items-center gap-3.5 rounded-xl border p-3.5 transition active:scale-[0.99]",
                    isActive
                      ? "border-emerald-500/40 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-950/35"
                      : "border-border/80 bg-card hover:bg-muted/50"
                  )}
                >
                  <div
                    className={clsx(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                      item.iconBg
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={clsx(
                        "truncate text-sm font-medium",
                        isActive
                          ? "text-emerald-700 dark:text-emerald-300"
                          : "text-foreground"
                      )}
                    >
                      {item.label}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                  <ChevronRight
                    className={clsx(
                      "h-4 w-4 shrink-0",
                      isActive
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-muted-foreground"
                    )}
                  />
                </Link>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
