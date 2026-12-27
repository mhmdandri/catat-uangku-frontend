"use client";

import React from "react";
import { cn } from "@/lib/utils";
import {
  formatRawNumericString,
  getCurrencyInputConfig,
  parseCurrencyInputToRaw,
} from "@/lib/accountHelpers";

interface CurrencyInputProps {
  id?: string;
  value: string;
  onValueChange: (rawNumericString: string) => void;
  currency?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  id,
  value,
  onValueChange,
  currency = "IDR",
  placeholder,
  disabled = false,
  required = false,
  className,
}) => {
  const config = getCurrencyInputConfig(currency);
  const displayValue = formatRawNumericString(value, currency);
  const resolvedPlaceholder =
    placeholder ?? (config.thousandsSep === "." ? "10.000" : "10,000");

  return (
    <div
      className={cn(
        "flex h-9 w-full items-center overflow-hidden rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow] dark:bg-input/30",
        "focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]",
        disabled && "pointer-events-none cursor-not-allowed opacity-50",
        className
      )}
    >
      <span className="flex shrink-0 items-center self-stretch border-r border-input bg-muted/50 px-3 text-sm font-medium text-muted-foreground select-none">
        {config.symbol}
      </span>
      <input
        id={id}
        type="text"
        inputMode={config.maxDecimals > 0 ? "decimal" : "numeric"}
        value={displayValue}
        onChange={(e) =>
          onValueChange(parseCurrencyInputToRaw(e.target.value, currency))
        }
        placeholder={resolvedPlaceholder}
        disabled={disabled}
        required={required}
        className="h-full w-full min-w-0 bg-transparent px-3 py-1 text-base tabular-nums placeholder:text-muted-foreground focus:outline-none md:text-sm"
      />
    </div>
  );
};
