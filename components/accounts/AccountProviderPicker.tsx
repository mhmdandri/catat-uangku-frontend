"use client";

import React, { useMemo, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { AccountLogo } from "@/components/ui/AccountLogo";
import {
  filterProviders,
  getFinLogoByCode,
  getProvidersByAccountType,
  type FinLogoCatalogItem,
} from "@/lib/finLogos";
import type { AccountType } from "@/lib/types/account";
import { cn } from "@/lib/utils";

interface AccountProviderPickerProps {
  id?: string;
  accountType: AccountType;
  value?: string | null;
  onChange: (provider: FinLogoCatalogItem | null) => void;
  disabled?: boolean;
}

export const AccountProviderPicker: React.FC<AccountProviderPickerProps> = ({
  id,
  accountType,
  value,
  onChange,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const { popular, all } = useMemo(
    () => getProvidersByAccountType(accountType),
    [accountType]
  );

  const selected = useMemo(() => getFinLogoByCode(value), [value]);

  const trimmedQuery = query.trim();
  const filteredAll = useMemo(
    () => filterProviders(all, trimmedQuery),
    [all, trimmedQuery]
  );

  const popularSet = useMemo(
    () => new Set(popular.map((p) => p.slug)),
    [popular]
  );

  const otherItems = useMemo(
    () => filteredAll.filter((item) => !popularSet.has(item.slug)),
    [filteredAll, popularSet]
  );

  if (accountType === "cash") {
    return null;
  }

  const entityLabel = accountType === "bank" ? "Bank" : "E-Wallet";

  const handleSelect = (provider: FinLogoCatalogItem | null) => {
    onChange(provider);
    setOpen(false);
    setQuery("");
  };

  return (
    <Popover
      modal
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          className={cn(
            "flex w-full items-center justify-between gap-2.5 rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-left text-sm transition hover:border-emerald-600/60 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:cursor-not-allowed disabled:opacity-60 min-h-11 sm:min-h-10"
          )}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <AccountLogo
              type={accountType}
              providerCode={selected?.slug ?? null}
              size="xs"
            />
            <span
              className={cn(
                "truncate",
                selected ? "text-foreground font-medium" : "text-muted-foreground"
              )}
            >
              {selected ? selected.name : `Pilih ${entityLabel}`}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {selected && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Hapus pilihan logo"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(null);
                }}
                className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </div>
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] min-w-[280px] p-0"
      >
        <div className="border-b border-border p-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                accountType === "bank"
                  ? "Cari bank atau kode bank (mis. BCA, 014)..."
                  : "Cari e-wallet (mis. GoPay, DANA, OVO)..."
              }
              className="w-full rounded-md border border-input bg-background py-1.5 pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              autoFocus
            />
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto overscroll-contain p-1.5">
          <button
            type="button"
            onClick={() => handleSelect(null)}
            className={cn(
              "flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-accent",
              !selected && "bg-emerald-50 dark:bg-emerald-950/40"
            )}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <AccountLogo type={accountType} providerCode={null} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-medium text-foreground">
                  Lainnya
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Gunakan ikon default {entityLabel.toLowerCase()}
                </p>
              </div>
            </div>
            {!selected && (
              <Check className="h-4 w-4 shrink-0 text-emerald-600" />
            )}
          </button>

          {trimmedQuery ? (
            filteredAll.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                {entityLabel} tidak ditemukan. Gunakan &ldquo;Lainnya&rdquo;.
              </p>
            ) : (
              <div className="mt-1 space-y-0.5">
                {filteredAll.map((item) => (
                  <ProviderRow
                    key={item.slug}
                    item={item}
                    accountType={accountType}
                    isSelected={selected?.slug === item.slug}
                    onSelect={handleSelect}
                  />
                ))}
              </div>
            )
          ) : (
            <>
              {popular.length > 0 && (
                <div className="mt-2">
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Populer
                  </p>
                  <div className="space-y-0.5">
                    {popular.map((item) => (
                      <ProviderRow
                        key={item.slug}
                        item={item}
                        accountType={accountType}
                        isSelected={selected?.slug === item.slug}
                        onSelect={handleSelect}
                      />
                    ))}
                  </div>
                </div>
              )}

              {otherItems.length > 0 && (
                <div className="mt-2 border-t border-border/60 pt-2">
                  <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Semua {entityLabel} ({otherItems.length})
                  </p>
                  <div className="space-y-0.5">
                    {otherItems.map((item) => (
                      <ProviderRow
                        key={item.slug}
                        item={item}
                        accountType={accountType}
                        isSelected={selected?.slug === item.slug}
                        onSelect={handleSelect}
                      />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};

interface ProviderRowProps {
  item: FinLogoCatalogItem;
  accountType: AccountType;
  isSelected: boolean;
  onSelect: (item: FinLogoCatalogItem) => void;
}

const ProviderRow: React.FC<ProviderRowProps> = ({
  item,
  accountType,
  isSelected,
  onSelect,
}) => {
  const bankCode = item.aliases.find((a) => /^\d{3}$/.test(a));

  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={cn(
        "flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition hover:bg-accent",
        isSelected && "bg-emerald-50 dark:bg-emerald-950/40"
      )}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <AccountLogo
          type={accountType}
          providerCode={item.slug}
          size="sm"
        />
        <div className="min-w-0">
          <p
            className={cn(
              "truncate text-sm",
              isSelected
                ? "font-semibold text-emerald-700 dark:text-emerald-300"
                : "text-foreground"
            )}
          >
            {item.name}
          </p>
          {bankCode && (
            <p className="text-[11px] text-muted-foreground">
              Kode bank: {bankCode}
            </p>
          )}
        </div>
      </div>
      {isSelected && (
        <Check className="h-4 w-4 shrink-0 text-emerald-600" />
      )}
    </button>
  );
};
