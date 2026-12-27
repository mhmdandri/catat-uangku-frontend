import { Filter, LoaderIcon, Search, X } from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { TransactionType } from "@/lib/types/transaction";

type Props = {
  filterType: "all" | TransactionType;
  onChangeFilter: (v: "all" | TransactionType) => void;
  searchQuery: string;
  onChangeSearch: (v: string) => void;
  onSubmitSearch?: () => void;
  onClearSearch?: () => void;
  onOpenAdvancedFilter?: () => void;
  hasActiveModalFilter?: boolean;
  periodLabel?: string | null;
  isDisabled?: boolean;
  isSearchDisabled?: boolean;
  isRefreshing?: boolean;
};

export default function FilterCard({
  filterType,
  onChangeFilter,
  searchQuery,
  onChangeSearch,
  onSubmitSearch,
  onClearSearch,
  onOpenAdvancedFilter,
  hasActiveModalFilter = false,
  periodLabel,
  isDisabled = false,
  isSearchDisabled = false,
  isRefreshing = false,
}: Props) {
  const handleClear = () => {
    if (onClearSearch) {
      onClearSearch();
      return;
    }
    onChangeSearch("");
  };

  return (
    <Card className="shadow-sm">
      <CardContent>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              enterKeyHint="search"
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onSubmitSearch?.();
                }
              }}
              placeholder="Cari transaksi..."
              aria-label="Cari transaksi"
              className={searchQuery || isRefreshing ? "pl-10 pr-9" : "pl-10"}
              disabled={isSearchDisabled}
            />
            {isRefreshing ? (
              <LoaderIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
            ) : searchQuery ? (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Hapus pencarian"
                disabled={isSearchDisabled}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
            <Button
              variant={filterType === "all" ? "default" : "outline"}
              onClick={() => onChangeFilter("all")}
              className="h-9 w-full sm:w-auto"
              disabled={isDisabled}
            >
              Semua
            </Button>
            <Button
              variant={filterType === "income" ? "default" : "outline"}
              onClick={() => onChangeFilter("income")}
              className="h-9 w-full sm:w-auto"
              disabled={isDisabled}
            >
              Pemasukan
            </Button>
            <Button
              variant={filterType === "expense" ? "default" : "outline"}
              onClick={() => onChangeFilter("expense")}
              className="h-9 w-full sm:w-auto"
              disabled={isDisabled}
            >
              Pengeluaran
            </Button>

            <Button
              variant={hasActiveModalFilter ? "default" : "outline"}
              onClick={onOpenAdvancedFilter}
              className="h-9 w-full gap-2 sm:w-auto"
              disabled={isDisabled}
            >
              {isRefreshing ? (
                <LoaderIcon className="h-4 w-4 animate-spin" />
              ) : (
                <Filter className="h-4 w-4" />
              )}
              Filter
            </Button>
          </div>
        </div>

        {periodLabel && (
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs sm:justify-start sm:text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              {isRefreshing && (
                <LoaderIcon className="h-3.5 w-3.5 animate-spin" />
              )}
              Periode aktif
            </span>
            <strong className="font-medium text-foreground">
              {periodLabel}
            </strong>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
