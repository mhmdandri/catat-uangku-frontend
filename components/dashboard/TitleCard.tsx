import { formatMoney } from "@/lib/accountHelpers";
import { cn } from "@/lib/utils";
import React from "react";
import { Skeleton } from "@/components/ui/skeleton";

interface TitleCardProps {
  total: number;
  title: string;
  icon: React.ReactNode;
  variant?: "primary" | "income" | "expense";
  currency?: string;
  subtitle?: string;
  isLoading?: boolean;
}

const TitleCard = ({
  total,
  title,
  icon,
  variant = "primary",
  currency = "IDR",
  subtitle,
  isLoading = false,
}: TitleCardProps) => {
  const variantStyle = {
    primary: "bg-gradient-to-br from-emerald-600 to-emerald-700 text-white",
    income:
      "border border-border bg-card text-emerald-600 dark:text-emerald-400",
    expense: "border border-border bg-card text-red-600 dark:text-red-400",
  } as const;

  const defaultSubtitle =
    variant === "income" || variant === "expense" ? "Bulan ini" : undefined;
  const resolvedSubtitle = subtitle ?? defaultSubtitle;

  return (
    <div className={`rounded-xl p-4 sm:p-6 shadow-sm ${variantStyle[variant]}`}>
      <div className="mb-2 flex items-center justify-between">
        <span
          className={cn(
            "text-xs sm:text-sm opacity-90",
            variant === "primary" ? "text-white" : "text-muted-foreground"
          )}
        >
          {title}
        </span>
        <div className="shrink-0 [&_svg]:h-5 [&_svg]:w-5 sm:[&_svg]:h-5 sm:[&_svg]:w-5">
          {icon}
        </div>
      </div>

      {isLoading ? (
        <Skeleton
          className={cn(
            "h-8 w-40",
            variant === "primary" ? "bg-white/25" : undefined
          )}
        />
      ) : (
        <p className="text-2xl sm:text-3xl font-semibold">
          {formatMoney(total, currency)}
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
