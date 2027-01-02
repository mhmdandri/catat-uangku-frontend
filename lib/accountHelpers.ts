import { Banknote, Building2, Smartphone } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  AddAccountFormData,
  Account,
  AccountPayload,
  AccountTotals,
  AccountType,
  Summary,
} from "./types/account";
import type { Transaction } from "./types/transaction";
import { usePreferencesStore } from "@/store/usePreferencesStore";

type AccountTypeStyle = {
  icon: LucideIcon;
  color: string;
};

export const accountTypeStyles: Record<AccountType, AccountTypeStyle> = {
  bank: { icon: Building2, color: "bg-blue-500" },
  "e-wallet": { icon: Smartphone, color: "bg-purple-500" },
  cash: { icon: Banknote, color: "bg-emerald-500" },
};

export const buildAccountNumber = (account: Account): string => {
  const num = account.number?.trim();
  if (!num) return "-";
  if (account.type === "bank") {
    return num.length <= 4 ? `***${num}` : `***${num.slice(-4)}`;
  }
  if (account.type === "e-wallet") {
    if (num.length <= 4) return num;
    if (num.length <= 8) {
      return `${num.slice(0, 2)}****${num.slice(-2)}`;
    }
    return `${num.slice(0, 4)}****${num.slice(-4)}`;
  }
  return num;
};

export function getAccountNumberFieldMeta(type: AccountType): {
  visible: boolean;
  label: string;
  placeholder: string;
} {
  if (type === "e-wallet") {
    return {
      visible: true,
      label: "No. HP / ID E-Wallet (Opsional)",
      placeholder: "Contoh: 0812-3456-7890",
    };
  }
  if (type === "bank") {
    return {
      visible: true,
      label: "No. Rekening (Opsional)",
      placeholder: "Contoh: 1234-5678-90",
    };
  }
  return {
    visible: false,
    label: "",
    placeholder: "",
  };
}

export const calculateAccountTotals = (accounts: Account[]): AccountTotals =>
  accounts.reduce(
    (totals, acc) => {
      const balance = acc.balance ?? 0;
      totals.totalBalance += balance;
      if (acc.type === "bank") totals.totalBankBalance += balance;
      if (acc.type === "e-wallet") totals.totalEWalletBalance += balance;
      if (acc.type === "cash") totals.totalCashBalance += balance;
      return totals;
    },
    {
      totalBalance: 0,
      totalBankBalance: 0,
      totalEWalletBalance: 0,
      totalCashBalance: 0,
    }
  );

export const shouldFetchTransactions = (
  accountId: string,
  transactionsByAccount: Record<string, Transaction[]>,
  transactionsLoading: Record<string, boolean>
): boolean =>
  !transactionsByAccount[accountId] && !transactionsLoading[accountId];

export const createAccountPayload = (
  formData: AddAccountFormData
): AccountPayload => ({
  name: formData.name.trim(),
  type: formData.type,
  provider_code:
    formData.type === "cash" ? null : formData.provider_code?.trim() || null,
  first_balance: formData.first_balance || 0,
  number: formData.type === "cash" ? null : formData.number?.trim() || null,
  currency: formData.currency?.trim() || "IDR",
  scope: "personal",
  is_shared: false,
  is_active: true,
});

export function calculateAccountTotalsByCurrency(
  accounts: Account[]
): Summary[] {
  const map = new Map<string, Summary>();

  for (const acc of accounts) {
    const currency = acc.currency ?? "IDR";
    const balance = acc.balance ?? 0;

    if (!map.has(currency)) {
      map.set(currency, {
        currency,
        totalBalance: 0,
        totalBankBalance: 0,
        totalEWalletBalance: 0,
        totalCashBalance: 0,
      });
    }

    const s = map.get(currency)!;
    s.totalBalance += balance;

    if (acc.type === "bank") s.totalBankBalance += balance;
    else if (acc.type === "e-wallet") s.totalEWalletBalance += balance;
    else if (acc.type === "cash") s.totalCashBalance += balance;
  }
  return Array.from(map.values()).sort((a, b) =>
    a.currency === "IDR"
      ? -1
      : b.currency === "IDR"
      ? 1
      : a.currency.localeCompare(b.currency)
  );
}

export const createInitialAccountForm = (
  defaultCurrency?: string
): AddAccountFormData => ({
  name: "",
  number: "",
  type: "bank",
  provider_code: null,
  currency:
    defaultCurrency || usePreferencesStore.getState().currency || "IDR",
  first_balance: 0,
});

export const CURRENCIES = [
  { code: "IDR", label: "Rupiah (IDR)", symbol: "Rp" },
  { code: "SGD", label: "Singapore Dollar (SGD)", symbol: "S$" },
  { code: "MYR", label: "Malaysian Ringgit (MYR)", symbol: "RM" },
  { code: "THB", label: "Thai Baht (THB)", symbol: "฿" },
  { code: "PHP", label: "Philippine Peso (PHP)", symbol: "₱" },
  { code: "VND", label: "Vietnamese Dong (VND)", symbol: "₫" },
  { code: "JPY", label: "Japanese Yen (JPY)", symbol: "¥" },
  { code: "CNY", label: "Chinese Yuan (CNY)", symbol: "¥" },
  { code: "KRW", label: "South Korean Won (KRW)", symbol: "₩" },
  { code: "INR", label: "Indian Rupee (INR)", symbol: "₹" },
  { code: "USD", label: "US Dollar (USD)", symbol: "$" },
  { code: "CAD", label: "Canadian Dollar (CAD)", symbol: "C$" },
  { code: "BRL", label: "Brazilian Real (BRL)", symbol: "R$" },
  { code: "MXN", label: "Mexican Peso (MXN)", symbol: "$" },
  { code: "EUR", label: "Euro (EUR)", symbol: "€" },
  { code: "GBP", label: "British Pound (GBP)", symbol: "£" },
  { code: "CHF", label: "Swiss Franc (CHF)", symbol: "CHF" },
  { code: "SEK", label: "Swedish Krona (SEK)", symbol: "kr" },
  { code: "NOK", label: "Norwegian Krone (NOK)", symbol: "kr" },
  { code: "DKK", label: "Danish Krone (DKK)", symbol: "kr" },
  { code: "SAR", label: "Saudi Riyal (SAR)", symbol: "﷼" },
  { code: "AED", label: "UAE Dirham (AED)", symbol: "د.إ" },
  { code: "AUD", label: "Australian Dollar (AUD)", symbol: "A$" },
  { code: "NZD", label: "New Zealand Dollar (NZD)", symbol: "NZ$" },
  { code: "ZAR", label: "South African Rand (ZAR)", symbol: "R" },
];

export const getCurrencyByCode = (code?: string) =>
  CURRENCIES.find((c) => c.code === code);

export const getCurrencySymbol = (code?: string) =>
  getCurrencyByCode(code)?.symbol ?? "Rp";

const DOT_THOUSANDS_CURRENCIES = new Set([
  "IDR",
  "EUR",
  "VND",
  "BRL",
  "DKK",
  "NOK",
  "SEK",
]);

const ZERO_DECIMAL_CURRENCIES = new Set(["IDR", "JPY", "KRW", "VND"]);

export function getCurrencyInputConfig(currency = "IDR"): {
  symbol: string;
  thousandsSep: "." | ",";
  decimalSep: "," | ".";
  maxDecimals: number;
} {
  const code = (currency || "IDR").toUpperCase();
  const useDotThousands = DOT_THOUSANDS_CURRENCIES.has(code);
  return {
    symbol: getCurrencySymbol(code),
    thousandsSep: useDotThousands ? "." : ",",
    decimalSep: useDotThousands ? "," : ".",
    maxDecimals: ZERO_DECIMAL_CURRENCIES.has(code) ? 0 : 2,
  };
}

function addThousandsSeparator(digits: string, sep: "." | ","): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

export function formatCurrencyInputNumber(
  value: number,
  currency = "IDR"
): string {
  if (!Number.isFinite(value) || value === 0) return "";
  const { thousandsSep, decimalSep, maxDecimals } =
    getCurrencyInputConfig(currency);
  const abs = Math.abs(value);
  const fixed =
    maxDecimals > 0
      ? Number(abs.toFixed(maxDecimals)).toString()
      : String(Math.round(abs));
  const [intPart, decPart] = fixed.split(".");
  const formattedInt = addThousandsSeparator(intPart || "0", thousandsSep);
  return decPart ? `${formattedInt}${decimalSep}${decPart}` : formattedInt;
}

export function parseCurrencyInput(
  raw: string,
  currency = "IDR"
): { display: string; numeric: number } {
  const { thousandsSep, decimalSep, maxDecimals } =
    getCurrencyInputConfig(currency);
  const trimmed = raw.trim();
  if (!trimmed) {
    return { display: "", numeric: 0 };
  }

  if (maxDecimals === 0) {
    const digitsOnly = trimmed.replace(/\D/g, "");
    if (!digitsOnly) return { display: "", numeric: 0 };
    const normalizedInt = digitsOnly.replace(/^0+(?=\d)/, "");
    return {
      display: addThousandsSeparator(normalizedInt, thousandsSep),
      numeric: Number(normalizedInt) || 0,
    };
  }

  // Strip everything except digits and decimal separator
  const escapedDec = decimalSep === "." ? "\\." : ",";
  const cleaned = trimmed.replace(new RegExp(`[^0-9${escapedDec}]`, "g"), "");
  const sepIndex = cleaned.indexOf(decimalSep);

  let rawInt = cleaned;
  let rawDec = "";
  let hasDecimal = false;

  if (sepIndex !== -1) {
    hasDecimal = true;
    rawInt = cleaned.slice(0, sepIndex);
    rawDec = cleaned
      .slice(sepIndex + 1)
      .replace(new RegExp(escapedDec, "g"), "")
      .slice(0, maxDecimals);
  }

  if (!rawInt && !hasDecimal) {
    return { display: "", numeric: 0 };
  }

  const normalizedInt = rawInt ? rawInt.replace(/^0+(?=\d)/, "") : "0";
  const formattedInt = addThousandsSeparator(normalizedInt, thousandsSep);
  const display = hasDecimal
    ? `${formattedInt}${decimalSep}${rawDec}`
    : formattedInt;
  const numericStr = rawDec ? `${normalizedInt}.${rawDec}` : normalizedInt;

  return {
    display,
    numeric: Number(numericStr) || 0,
  };
}

export function parseCurrencyInputToRaw(
  input: string,
  currency = "IDR"
): string {
  const { decimalSep, maxDecimals } = getCurrencyInputConfig(currency);
  const trimmed = input.trim();
  if (!trimmed) return "";

  if (maxDecimals === 0) {
    const digitsOnly = trimmed.replace(/\D/g, "");
    if (!digitsOnly) return "";
    return digitsOnly.replace(/^0+(?=\d)/, "");
  }

  const escapedDec = decimalSep === "." ? "\\." : ",";
  const cleaned = trimmed.replace(new RegExp(`[^0-9${escapedDec}]`, "g"), "");
  const sepIndex = cleaned.indexOf(decimalSep);

  if (sepIndex === -1) {
    if (!cleaned) return "";
    return cleaned.replace(/^0+(?=\d)/, "");
  }

  const rawInt = cleaned.slice(0, sepIndex);
  const rawDec = cleaned
    .slice(sepIndex + 1)
    .replace(new RegExp(escapedDec, "g"), "")
    .slice(0, maxDecimals);
  const normalizedInt = rawInt ? rawInt.replace(/^0+(?=\d)/, "") : "0";
  return `${normalizedInt}.${rawDec}`;
}

export function formatRawNumericString(
  rawNumeric: string,
  currency = "IDR"
): string {
  if (!rawNumeric) return "";
  const { thousandsSep, decimalSep, maxDecimals } =
    getCurrencyInputConfig(currency);

  const sanitized = rawNumeric.replace(/[^0-9.]/g, "");
  if (!sanitized) return "";

  const dotIdx = sanitized.indexOf(".");
  const rawInt = dotIdx === -1 ? sanitized : sanitized.slice(0, dotIdx);
  const normalizedInt = rawInt ? rawInt.replace(/^0+(?=\d)/, "") : "0";
  const formattedInt = addThousandsSeparator(normalizedInt, thousandsSep);

  if (maxDecimals === 0 || dotIdx === -1) {
    return formattedInt;
  }

  const rawDec = sanitized
    .slice(dotIdx + 1)
    .replace(/\./g, "")
    .slice(0, maxDecimals);
  return `${formattedInt}${decimalSep}${rawDec}`;
}

export const formatMoney = (
  amount: number,
  currency = "IDR",
  locale = "id-ID"
) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
