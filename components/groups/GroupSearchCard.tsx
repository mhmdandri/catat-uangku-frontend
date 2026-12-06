"use client";

import { Search, X } from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { Input } from "../ui/input";

type Props = {
  searchQuery: string;
  onChangeSearch: (value: string) => void;
  filteredCount: number;
  totalCount: number;
  isDisabled?: boolean;
};

export default function GroupSearchCard({
  searchQuery,
  onChangeSearch,
  filteredCount,
  totalCount,
  isDisabled = false,
}: Props) {
  const hasSearch = searchQuery.trim().length > 0;

  return (
    <Card className="shadow-sm">
      <CardContent>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Cari grup, tipe, atau anggota..."
              aria-label="Cari grup"
              className={searchQuery ? "pl-10 pr-9" : "pl-10"}
              disabled={isDisabled}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onChangeSearch("")}
                aria-label="Hapus pencarian"
                disabled={isDisabled}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {hasSearch && (
            <p className="text-xs text-muted-foreground sm:shrink-0">
              Menampilkan{" "}
              <strong className="font-medium text-foreground tabular-nums">
                {filteredCount}
              </strong>{" "}
              dari{" "}
              <strong className="font-medium text-foreground tabular-nums">
                {totalCount}
              </strong>{" "}
              grup
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
