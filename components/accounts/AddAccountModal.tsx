import { LoaderIcon, X } from "lucide-react";
import React, { useState } from "react";
import { SelectCurrency } from "../SelectCurrency";
import { AccountProviderPicker } from "./AccountProviderPicker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  formatCurrencyInputNumber,
  getAccountNumberFieldMeta,
  getCurrencyInputConfig,
  parseCurrencyInput,
} from "@/lib/accountHelpers";
import { getFinLogoByCode, type FinLogoCatalogItem } from "@/lib/finLogos";
import { AddAccountFormData, AccountType } from "@/lib/types/account";

interface AddAccountModalProps {
  open: boolean;
  formData: AddAccountFormData;
  onClose: () => void;
  onChange: (data: AddAccountFormData) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  isLoading?: boolean;
}

const AddAccountForm: React.FC<Omit<AddAccountModalProps, "open">> = ({
  formData,
  onClose,
  onChange,
  onSubmit,
  isLoading = false,
}) => {
  const activeCurrency = formData.currency || "IDR";
  const currencyConfig = getCurrencyInputConfig(activeCurrency);
  const numberFieldMeta = getAccountNumberFieldMeta(formData.type);
  const [balanceInput, setBalanceInput] = useState<string>(() =>
    formatCurrencyInputNumber(formData.first_balance, activeCurrency)
  );

  const handleCurrencyChange = (nextCurrency: string) => {
    const nextFormatted = formatCurrencyInputNumber(
      formData.first_balance,
      nextCurrency
    );
    const { display, numeric } = parseCurrencyInput(
      nextFormatted,
      nextCurrency
    );
    setBalanceInput(display);
    onChange({
      ...formData,
      currency: nextCurrency,
      first_balance: numeric,
    });
  };

  const handleBalanceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { display, numeric } = parseCurrencyInput(
      e.target.value,
      activeCurrency
    );
    setBalanceInput(display);
    onChange({
      ...formData,
      first_balance: numeric,
    });
  };

  const handleProviderChange = (provider: FinLogoCatalogItem | null) => {
    const prevProviderName = getFinLogoByCode(formData.provider_code)?.name;
    const currentName = formData.name.trim();
    const shouldAutoFillName =
      provider !== null &&
      (currentName === "" ||
        (prevProviderName !== undefined && currentName === prevProviderName));

    onChange({
      ...formData,
      provider_code: provider?.slug ?? null,
      name: shouldAutoFillName ? provider.name : formData.name,
    });
  };

  return (
    <div
      data-guide-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6 sm:p-6"
    >
      <div className="max-h-[92vh] w-full max-w-sm sm:max-w-md overflow-y-auto rounded-xl bg-card border border-border p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl text-foreground">Tambah Rekening Baru</h3>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="rounded-lg p-2 transition hover:bg-gray-100 dark:hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <div data-guide-target="account-fields" className="space-y-4">
            <div>
              <label
                htmlFor="type"
                className="mb-2 block text-sm text-muted-foreground"
              >
                Tipe Rekening
              </label>
              <Select
                name="type"
                value={formData.type}
                onValueChange={(value) => {
                  const nextType = value as AccountType;
                  const typeChanged = nextType !== formData.type;
                  onChange({
                    ...formData,
                    type: nextType,
                    provider_code: typeChanged ? null : formData.provider_code,
                    number: nextType === "cash" ? "" : formData.number,
                  });
                }}
                disabled={isLoading}
              >
                <SelectTrigger
                  id="type"
                  className="w-full h-auto min-h-11 sm:min-h-10 py-2.5 sm:py-2"
                >
                  <SelectValue placeholder="Pilih tipe rekening" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank" className="py-2.5 sm:py-2">
                    Bank
                  </SelectItem>
                  <SelectItem value="e-wallet" className="py-2.5 sm:py-2">
                    E-Wallet
                  </SelectItem>
                  <SelectItem value="cash" className="py-2.5 sm:py-2">
                    Cash
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.type !== "cash" && (
              <div>
                <label
                  htmlFor="provider"
                  className="mb-2 block text-sm text-muted-foreground"
                >
                  {formData.type === "bank" ? "Pilih Bank" : "Pilih E-Wallet"}
                </label>
                <AccountProviderPicker
                  id="provider"
                  accountType={formData.type}
                  value={formData.provider_code}
                  onChange={handleProviderChange}
                  disabled={isLoading}
                />
              </div>
            )}

            <div>
              <label
                htmlFor="nama"
                className="mb-2 block text-sm text-muted-foreground"
              >
                Nama Rekening
              </label>
              <input
                id="nama"
                type="text"
                value={formData.name}
                onChange={(e) => onChange({ ...formData, name: e.target.value })}
                className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-foreground px-4 py-2.5 sm:py-2 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                placeholder={
                  formData.type === "e-wallet"
                    ? "Contoh: GoPay - Harian"
                    : formData.type === "cash"
                      ? "Contoh: Dompet Tunai"
                      : "Contoh: BCA - Main"
                }
                disabled={isLoading}
                required
              />
            </div>
          </div>

          {numberFieldMeta.visible && (
            <div>
              <label
                htmlFor="no"
                className="mb-2 block text-sm text-muted-foreground"
              >
                {numberFieldMeta.label}
              </label>
              <input
                id="no"
                type="text"
                maxLength={50}
                value={formData.number}
                onChange={(e) =>
                  onChange({ ...formData, number: e.target.value })
                }
                className="w-full rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-foreground px-4 py-2.5 sm:py-2 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                placeholder={numberFieldMeta.placeholder}
                disabled={isLoading}
              />
            </div>
          )}

          <div>
            <label
              htmlFor="currency"
              className="mb-2 block text-sm text-muted-foreground"
            >
              Mata Uang
            </label>
            <SelectCurrency
              id="currency"
              value={formData.currency || ""}
              onChange={handleCurrencyChange}
              disabled={isLoading}
            />
          </div>

          <div>
            <label
              htmlFor="balance"
              className="mb-2 block text-sm text-muted-foreground"
            >
              Saldo Awal
            </label>
            <div className="flex items-center overflow-hidden rounded-lg border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-600/20">
              <span className="flex shrink-0 items-center self-stretch border-r border-gray-200 dark:border-zinc-800 bg-muted/50 px-3 text-sm font-medium text-muted-foreground select-none">
                {currencyConfig.symbol}
              </span>
              <input
                id="balance"
                type="text"
                inputMode={
                  currencyConfig.maxDecimals > 0 ? "decimal" : "numeric"
                }
                value={balanceInput}
                onChange={handleBalanceChange}
                className="w-full bg-transparent text-foreground px-3.5 py-2.5 sm:py-2 tabular-nums focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                placeholder="0"
                disabled={isLoading}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="w-full sm:flex-1 rounded-lg border border-border px-4 py-2.5 text-foreground transition hover:bg-gray-50 dark:hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="submit"
              data-guide-target="account-save"
              disabled={isLoading}
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading && <LoaderIcon className="h-4 w-4 animate-spin" />}
              Tambah Rekening
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const AddAccountModal: React.FC<AddAccountModalProps> = ({
  open,
  ...props
}) => {
  if (!open) return null;
  return <AddAccountForm {...props} />;
};
