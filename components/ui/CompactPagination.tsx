"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import type { TransactionPagination } from "@/lib/types/transaction";

type CompactPaginationProps = {
  pagination?: TransactionPagination;
  itemLabel?: string;
  isDisabled?: boolean;
  onPageChange?: (page: number) => void;
  className?: string;
};

/** Compact mobile-first pagination footer shown only when multiple pages exist. */
export function CompactPagination({
  pagination,
  itemLabel = "item",
  isDisabled = false,
  onPageChange,
  className,
}: CompactPaginationProps) {
  const currentPage = pagination?.page ?? 1;
  const totalPages = pagination?.total_pages ?? 0;
  const totalItems = pagination?.total_items ?? 0;

  if (totalPages <= 1) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 border-t border-border/60 pt-2.5",
        className
      )}
    >
      <p className="text-xs text-muted-foreground tabular-nums">
        Hal {currentPage} / {totalPages}
        <span className="hidden sm:inline">
          {" "}
          • {totalItems} {itemLabel}
        </span>
      </p>
      <div className="flex items-center gap-1.5">
        <Button
          type="button"
          size="icon"
          variant="outline"
          className="h-8 w-8"
          onClick={() => onPageChange?.(currentPage - 1)}
          disabled={isDisabled || currentPage <= 1}
          aria-label="Halaman sebelumnya"
          title="Halaman sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="outline"
          className="h-8 w-8"
          onClick={() => onPageChange?.(currentPage + 1)}
          disabled={isDisabled || currentPage >= totalPages}
          aria-label="Halaman berikutnya"
          title="Halaman berikutnya"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
