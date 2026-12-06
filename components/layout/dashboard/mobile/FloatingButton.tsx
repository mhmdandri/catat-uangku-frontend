"use client";

import { useState } from "react";
import { ArrowRightLeft, Plus, TrendingDown, TrendingUp } from "lucide-react";
import { usePathname } from "next/navigation";
import { useModalStore } from "@/store/useModalStore";
import { useDeviceStore } from "@/store/useDeviceStore";

export function FloatingButton() {
  const pathname = usePathname();
  const { openModal } = useModalStore();
  const isMobile = useDeviceStore((state) => state.isMobile);
  const [openPathname, setOpenPathname] = useState<string | null>(null);

  const isTransactionMenuPage =
    pathname.startsWith("/dashboard/transactions") ||
    pathname.startsWith("/dashboard/groups/");
  const menuOpen = isTransactionMenuPage && openPathname === pathname;

  const handleMainClick = () => {
    if (isTransactionMenuPage) {
      setOpenPathname((prev) => (prev === pathname ? null : pathname));
      return;
    }
    if (pathname.startsWith("/dashboard/accounts")) {
      openModal("account");
      return;
    }
    if (pathname === "/dashboard/groups") {
      openModal("group");
      return;
    }
    if (pathname === "/dashboard") {
      openModal("transaction");
      return;
    }
  };

  const handleSelectAction = (
    action: "transfer" | "income" | "expense"
  ) => {
    setOpenPathname(null);
    if (action === "transfer") {
      openModal("transfer");
      return;
    }
    openModal("transaction", { type: action });
  };

  const showFab =
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/transactions") ||
    pathname.startsWith("/dashboard/accounts") ||
    pathname.startsWith("/dashboard/goals") ||
    pathname.startsWith("/dashboard/groups");

  if (!showFab || !isMobile) return null;

  const transactionOptions = [
    {
      id: "transfer" as const,
      label: "Transfer",
      icon: ArrowRightLeft,
      badgeClass:
        "bg-blue-500/15 text-blue-600 dark:text-blue-400",
    },
    {
      id: "income" as const,
      label: "Pemasukan",
      icon: TrendingUp,
      badgeClass:
        "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    },
    {
      id: "expense" as const,
      label: "Pengeluaran",
      icon: TrendingDown,
      badgeClass:
        "bg-red-500/15 text-red-600 dark:text-red-400",
    },
  ];

  return (
    <>
      {menuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px]"
          onClick={() => setOpenPathname(null)}
          aria-hidden="true"
        />
      )}

      <div className="fixed right-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-2.5">
        {menuOpen && (
          <div
            className="flex flex-col items-end gap-2"
            role="menu"
            aria-label="Pilihan transaksi"
          >
            {transactionOptions.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="menuitem"
                  onClick={() => handleSelectAction(option.id)}
                  className="flex items-center gap-2.5 rounded-full border border-border bg-card py-1.5 pl-3.5 pr-1.5 shadow-lg transition hover:bg-accent active:scale-95"
                >
                  <span className="text-sm font-medium text-foreground">
                    {option.label}
                  </span>
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full ${option.badgeClass}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={handleMainClick}
          aria-label={menuOpen ? "Tutup menu tambah" : "Tambah"}
          aria-expanded={isTransactionMenuPage ? menuOpen : undefined}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg transition hover:bg-emerald-700 active:scale-95"
        >
          <Plus
            className={`h-6 w-6 transition-transform duration-200 ${
              menuOpen ? "rotate-45" : ""
            }`}
          />
        </button>
      </div>
    </>
  );
}
