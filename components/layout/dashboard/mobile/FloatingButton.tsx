"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useModalStore } from "@/store/useModalStore";
import { useDeviceStore } from "@/store/useDeviceStore";
import { FloatingActionMenu } from "@/components/ui/FloatingActionMenu";
import { getTransactionFloatingOptions } from "@/lib/floatingMenuOptions";

export function FloatingButton() {
  const pathname = usePathname();
  const { openModal } = useModalStore();
  const isMobile = useDeviceStore((state) => state.isMobile);
  const [openPathname, setOpenPathname] = useState<string | null>(null);

  const isTransactionMenuPage = pathname.startsWith("/dashboard/transactions");
  const menuOpen = isTransactionMenuPage && openPathname === pathname;

  const showFab =
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/transactions") ||
    pathname.startsWith("/dashboard/accounts") ||
    pathname.startsWith("/dashboard/goals") ||
    pathname === "/dashboard/groups";

  if (!showFab || !isMobile) return null;

  const transactionOptions = isTransactionMenuPage
    ? getTransactionFloatingOptions({
        onTransfer: () => openModal("transfer"),
        onIncome: () => openModal("transaction", { type: "income" }),
        onExpense: () => openModal("transaction", { type: "expense" }),
      })
    : [];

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
    }
  };

  return (
    <FloatingActionMenu
      options={transactionOptions}
      open={menuOpen}
      onOpenChange={(nextOpen) => setOpenPathname(nextOpen ? pathname : null)}
      onMainClick={handleMainClick}
      hasSubmenu={isTransactionMenuPage}
      menuAriaLabel="Pilihan transaksi"
      mainAriaLabel="Tambah"
      closeAriaLabel="Tutup menu tambah"
    />
  );
}
