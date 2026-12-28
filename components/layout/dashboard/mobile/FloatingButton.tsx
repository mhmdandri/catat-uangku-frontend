"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { CreditCard, Users } from "lucide-react";
import { useModalStore } from "@/store/useModalStore";
import { useAssistantStore } from "@/store/useAssistantStore";
import {
  FloatingActionMenu,
  type FloatingActionMenuOption,
} from "@/components/ui/FloatingActionMenu";
import { getTransactionFloatingOptions } from "@/lib/floatingMenuOptions";

export function FloatingButton() {
  const pathname = usePathname();
  const { openModal } = useModalStore();
  const isAssistantWidgetOpen = useAssistantStore((s) => s.isWidgetOpen);
  const setFabMenuOpen = useAssistantStore((s) => s.setFabMenuOpen);
  const [openPathname, setOpenPathname] = useState<string | null>(null);

  if (isAssistantWidgetOpen) return null;

  const isDashboardPage = pathname === "/dashboard";
  const isTransactionsPage = pathname.startsWith("/dashboard/transactions");
  const isAccountsPage = pathname.startsWith("/dashboard/accounts");
  const isGroupsPage = pathname === "/dashboard/groups";

  const showFab =
    isDashboardPage || isTransactionsPage || isAccountsPage || isGroupsPage;

  if (!showFab) return null;

  const personalTransactionOptions = getTransactionFloatingOptions({
    onTransfer: () => openModal("transfer"),
    onIncome: () => openModal("transaction", { type: "income" }),
    onExpense: () => openModal("transaction", { type: "expense" }),
  });

  let options: FloatingActionMenuOption[] = [];
  let menuAriaLabel = "Pilihan aksi";

  if (isDashboardPage || isTransactionsPage) {
    options = personalTransactionOptions;
    menuAriaLabel = "Pilihan transaksi";
  } else if (isAccountsPage) {
    options = [
      {
        id: "add-account",
        label: "Tambah Rekening",
        icon: CreditCard,
        badgeClass: "bg-teal-500/15 text-teal-600 dark:text-teal-400",
        onSelect: () => openModal("account"),
      },
      ...personalTransactionOptions,
    ];
    menuAriaLabel = "Pilihan rekening dan transaksi";
  } else if (isGroupsPage) {
    options = [
      {
        id: "add-group",
        label: "Buat Grup",
        icon: Users,
        badgeClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
        onSelect: () => openModal("group"),
      },
    ];
    menuAriaLabel = "Pilihan grup";
  }

  const menuOpen = openPathname === pathname;

  return (
    <FloatingActionMenu
      options={options}
      open={menuOpen}
      onOpenChange={(nextOpen) => {
        setOpenPathname(nextOpen ? pathname : null);
        setFabMenuOpen(nextOpen);
      }}
      hasSubmenu={options.length > 0}
      menuAriaLabel={menuAriaLabel}
      mainAriaLabel="Tambah"
      closeAriaLabel="Tutup menu tambah"
    />
  );
}
