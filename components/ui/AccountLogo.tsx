"use client";

import React from "react";
import { accountTypeStyles } from "@/lib/accountHelpers";
import { getFinLogoByCode, getFinLogoSrc } from "@/lib/finLogos";
import type { AccountType } from "@/lib/types/account";
import { cn } from "@/lib/utils";

export type AccountLogoSize = "xs" | "sm" | "md" | "lg";

interface AccountLogoProps {
  type: AccountType;
  providerCode?: string | null;
  size?: AccountLogoSize;
  className?: string;
}

const SIZE_CONFIG: Record<
  AccountLogoSize,
  {
    box: string;
    logoPadding: string;
    icon: string;
  }
> = {
  xs: {
    box: "h-6 w-6 rounded-md",
    logoPadding: "p-0.5",
    icon: "h-3.5 w-3.5",
  },
  sm: {
    box: "h-8 w-8 rounded-lg",
    logoPadding: "p-1",
    icon: "h-4 w-4",
  },
  md: {
    box: "h-10 w-10 rounded-xl",
    logoPadding: "p-1.5",
    icon: "h-4 w-4",
  },
  lg: {
    box: "h-11 w-11 sm:h-12 sm:w-12 rounded-xl",
    logoPadding: "p-1.5",
    icon: "h-5 w-5 sm:h-6 sm:w-6",
  },
};

export const AccountLogo: React.FC<AccountLogoProps> = ({
  type,
  providerCode,
  size = "md",
  className,
}) => {
  const cfg = SIZE_CONFIG[size];
  const logoMeta = type === "cash" ? null : getFinLogoByCode(providerCode);
  const logoSrc = logoMeta ? getFinLogoSrc(logoMeta.slug) : null;

  if (logoMeta && logoSrc) {
    return (
      <div
        className={cn(
          "shrink-0 flex items-center justify-center overflow-hidden bg-white border border-border/80 shadow-xs",
          cfg.box,
          cfg.logoPadding,
          className
        )}
        title={logoMeta.name}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoSrc}
          alt={logoMeta.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  const style = accountTypeStyles[type] ?? accountTypeStyles.bank;
  const Icon = style.icon;

  return (
    <div
      className={cn(
        "shrink-0 flex items-center justify-center",
        style.color,
        cfg.box,
        className
      )}
    >
      <Icon className={cn("text-white", cfg.icon)} />
    </div>
  );
};
