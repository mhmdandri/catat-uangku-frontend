import { formatMoney } from "@/lib/accountHelpers";
import { cn } from "@/lib/utils";
import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

interface TitleCardProps {
  total: number;
  title: string;
  icon: React.ReactNode;
  variant?: "primary" | "neutral" | "income" | "expense";
  currency?: string;
  format?: "currency" | "number";
  subtitle?: string;
  isLoading?: boolean;
  compactMobile?: boolean;
  className?: string;
}

const TitleCard = ({
  total,
  title,
  icon,
  variant = "primary",
  currency = "IDR",
  format = "currency",
  subtitle,
  isLoading = false,
  compactMobile = false,
  className,
}: TitleCardProps) => {
  const variantStyle = {
    primary: "bg-gradient-to-br from-emerald-600 to-emerald-700 text-white",
    neutral: "border border-border bg-card text-foreground",
    income:
      "border border-border bg-card text-emerald-600 dark:text-emerald-400",
    expense: "border border-border bg-card text-red-600 dark:text-red-400",
  } as const;

  const defaultSubtitle =
    variant === "income" || variant === "expense" ? "Bulan ini" : undefined;
  const resolvedSubtitle = subtitle ?? defaultSubtitle;

  return (
    <div
      className={cn(
        "rounded-xl shadow-sm",
        compactMobile ? "p-3.5 sm:p-6" : "p-4 sm:p-6",
        variantStyle[variant],
        className
      )}
    >
      <div
        className={cn(
          "flex items-center justify-between gap-1.5",
          compactMobile ? "mb-1.5 sm:mb-2" : "mb-2"
        )}
      >
        <span
          className={cn(
            "truncate text-xs sm:text-sm opacity-90",
            variant === "primary" ? "text-white" : "text-muted-foreground"
          )}
        >
          {title}
        </span>
        <div
          className={cn(
            "shrink-0",
            compactMobile
              ? "[&_svg]:h-4 [&_svg]:w-4 sm:[&_svg]:h-5 sm:[&_svg]:w-5"
              : "[&_svg]:h-5 [&_svg]:w-5"
          )}
        >
          {icon}
        </div>
      </div>

      {isLoading ? (
        <Skeleton
          className={cn(
            compactMobile ? "h-6 sm:h-8 w-full max-w-28 sm:max-w-40" : "h-8 w-40",
            variant === "primary" ? "bg-white/25" : undefined
          )}
        />
      ) : (
        <p
          className={cn(
            "truncate font-semibold tabular-nums",
            compactMobile
              ? "text-base min-[390px]:text-lg sm:text-3xl"
              : "text-2xl sm:text-3xl"
          )}
        >
          {format === "number"
            ? (total ?? 0).toLocaleString("id-ID")
            : formatMoney(total, currency)}
        </p>
      )}

      {resolvedSubtitle && (
        <p
          className={cn(
            "mt-1 text-xs",
            variant === "primary" ? "text-white/80" : "text-muted-foreground"
          )}
        >
          {resolvedSubtitle}
        </p>
      )}
    </div>
  );
};

export default TitleCard;
