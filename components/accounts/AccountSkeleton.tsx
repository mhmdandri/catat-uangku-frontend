"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { Wallet } from "lucide-react";
import React from "react";

interface AccountSummarySkeletonProps {
  slidesToShow?: number;
}

export const AccountSummarySkeleton: React.FC<AccountSummarySkeletonProps> = ({
  slidesToShow = 1,
}) => {
  const isSingle = slidesToShow === 1;

  return (
    <div className="mb-6">
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-emerald-600 via-emerald-600 to-emerald-700 p-6 shadow-xl sm:p-8">
        <div className="pointer-events-none absolute inset-0 opacity-10">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white blur-3xl" />
          <div className="absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-white blur-3xl" />
        </div>

        <div className="relative">
          <div className="mb-6 flex items-start justify-between">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-4 rounded bg-white/30" />
                <Skeleton className="h-4 w-24 bg-white/30" />
              </div>
              <Skeleton className="h-3 w-36 bg-white/20" />
            </div>

            <div className="flex items-center gap-2">
              {!isSingle && (
                <>
                  <Skeleton className="h-10 w-10 rounded-xl bg-white/20" />
                  <Skeleton className="h-10 w-10 rounded-xl bg-white/20" />
                </>
              )}
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                <Wallet className="h-6 w-6 text-white/50" />
              </div>
            </div>
          </div>

          <div
            className={`grid gap-4 ${
              slidesToShow === 1
                ? "grid-cols-1"
                : slidesToShow === 2
                ? "grid-cols-1 sm:grid-cols-2"
                : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {Array.from({ length: slidesToShow }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-white/10 p-5 backdrop-blur-md"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-8 w-8 rounded-lg bg-white/25" />
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-12 bg-white/30" />
                      {!isSingle && (
                        <Skeleton className="h-3 w-16 bg-white/20" />
                      )}
                    </div>
                  </div>
                  <Skeleton className="h-5 w-5 rounded bg-white/25" />
                </div>

                <div className="mb-4 space-y-1.5">
                  <Skeleton className="h-3 w-12 bg-white/20" />
                  <Skeleton
                    className={
                      isSingle
                        ? "h-9 w-52 bg-white/30 sm:h-10 sm:w-64"
                        : "h-8 w-40 bg-white/30"
                    }
                  />
                </div>

                <div className="grid grid-cols-3 gap-3 border-t border-white/20 pt-4">
                  {[
                    "bg-blue-300/70",
                    "bg-purple-300/70",
                    "bg-emerald-300/70",
                  ].map((dotClass, bIdx) => (
                    <div key={bIdx} className="space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`}
                        />
                        <Skeleton className="h-3 w-12 bg-white/20" />
                      </div>
                      <Skeleton className="h-4 w-20 max-w-full bg-white/30" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AccountCardGridSkeleton: React.FC<{ count?: number }> = ({
  count = 3,
}) => {
  return (
    <div className="mb-4 sm:mb-6 grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm"
        >
          {/* Header: Icon + Name & Account Number + Action icons */}
          <div className="mb-4 flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Skeleton className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-4 sm:h-5 w-32 max-w-full" />
                <Skeleton className="h-3 sm:h-3.5 w-24" />
              </div>
            </div>
            <div className="flex shrink-0 gap-1">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
          </div>

          {/* Balance: Label + Currency Pill + Amount */}
          <div className="mb-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-12" />
              <Skeleton className="h-5 w-11 rounded-full" />
            </div>
            <Skeleton className="h-7 sm:h-8 w-40" />
          </div>

          {/* Footer pill: Transaction count + Account type */}
          <div className="flex items-center justify-between rounded-lg bg-gray-50 dark:bg-white/5 px-3 py-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded" />
              <Skeleton className="h-3.5 w-28" />
            </div>
            <Skeleton className="h-3.5 w-14" />
          </div>
        </div>
      ))}
    </div>
  );
};

export const AccountStatsSkeleton: React.FC = () => {
  return (
    <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm"
        >
          <div className="mb-3 sm:mb-4 flex items-center justify-between">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-5 w-5 sm:h-6 sm:w-6 rounded" />
          </div>
          <Skeleton className="h-8 sm:h-9 w-28" />
          <Skeleton className="mt-2 h-4 w-32" />
        </div>
      ))}
    </div>
  );
};

/** Full-page detailed loading skeleton matching AccountSummary, AccountCard grid, and AccountStats. */
export const AccountPageSkeleton: React.FC = () => {
  return (
    <div>
      <AccountSummarySkeleton />
      <AccountCardGridSkeleton />
      <AccountStatsSkeleton />
    </div>
  );
};
