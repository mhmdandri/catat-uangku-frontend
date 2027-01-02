import { Calendar, Edit, Trash2, Users } from "lucide-react";
import TransactionMobileList from "./TransactionMobileList";
import { Card } from "../ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Button } from "../ui/button";
import CategoryIcon from "../ui/CategoryIcon";
import { EmptyPage } from "../EmptyPage";
import { useModalStore } from "@/store/useModalStore";
import { Transaction, TransactionPagination } from "@/lib/types/transaction";
import { Skeleton } from "../ui/skeleton";
import { CompactPagination } from "../ui/CompactPagination";

type Props = {
  transactions?: Transaction[];
  pagination?: TransactionPagination;
  onPageChange?: (page: number) => void;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  isLoading?: boolean;
  isActionDisabled?: boolean;
  hasActiveFilter?: boolean;
  onResetFilters?: () => void;
};

export default function TransactionTable({
  transactions,
  pagination,
  onPageChange,
  onEdit,
  onDelete,
  isLoading = false,
  isActionDisabled = false,
  hasActiveFilter = false,
  onResetFilters,
}: Props) {
  const { openModal } = useModalStore();

  return (
    <>
      <Card className="gap-4 py-4 shadow-sm md:gap-6 md:py-6">
        <TransactionMobileList
          transactions={transactions ?? []}
          onEdit={onEdit}
          onDelete={onDelete}
          isLoading={isLoading}
          isActionDisabled={isActionDisabled}
        />

        <div className="hidden overflow-x-auto md:block">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="min-w-[140px]">Tanggal</TableHead>
                <TableHead className="min-w-[260px]">Deskripsi</TableHead>
                <TableHead className="min-w-[140px]">Kategori</TableHead>
                <TableHead className="min-w-[140px]">Rekening</TableHead>
                <TableHead className="min-w-[140px] text-right">
                  Jumlah
                </TableHead>
                <TableHead className="min-w-[120px] text-center">
                  Aksi
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoading
                ? Array.from({ length: 10 }).map((_, idx) => (
                    <TableRow key={`skeleton-${idx}`}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Skeleton className="h-4 w-4" />
                          <Skeleton className="h-4 w-24" />
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Skeleton className="h-8 w-8 rounded-md" />
                          <div className="space-y-2">
                            <Skeleton className="h-3 w-32" />
                            <Skeleton className="h-3 w-24" />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-5 w-20 rounded-full" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-20" />
                      </TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="ml-auto h-4 w-24" />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Skeleton className="h-8 w-8 rounded-md" />
                          <Skeleton className="h-8 w-8 rounded-md" />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                : transactions?.map((t) => {
                    const isGroup = t.scope === "group" || Boolean(t.group_id);
                    return (
                      <TableRow key={t.id} className="hover:bg-muted/40">
                        <TableCell>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            {t.date}
                          </div>
                        </TableCell>

                        <TableCell>
                          <div className="flex items-center gap-3">
                            <CategoryIcon
                              iconName={t.category?.icon}
                              color={t.category?.color}
                              size={20}
                              showBackground={true}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-foreground">
                                {t.title || "-"}
                              </p>
                              {t.description && (
                                <p className="truncate text-xs text-muted-foreground">
                                  {t.description}
                                </p>
                              )}
                            </div>
                            {isGroup && (
                              <span
                                title="Transaksi Grup"
                                aria-label="Transaksi Grup"
                                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
                              >
                                <Users
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </span>
                            )}
                          </div>
                        </TableCell>

                        <TableCell>
                          <span className="inline-flex rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                            {t.category?.name || "-"}
                          </span>
                        </TableCell>

                        <TableCell className="text-sm text-muted-foreground">
                          {t.transaction_lines?.[0]?.account_name || "-"}
                        </TableCell>

                        <TableCell className="text-right">
                          <span
                            className={
                              t.type === "income"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-red-600 dark:text-red-400"
                            }
                          >
                            {t.type === "income" ? "+" : "-"} Rp{" "}
                            {Math.abs(t.total_amount ?? 0).toLocaleString(
                              "id-ID"
                            )}
                          </span>
                        </TableCell>

                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onEdit?.(t.id)}
                              aria-label="Edit transaksi"
                              disabled={isActionDisabled}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => onDelete?.(t.id)}
                              className="text-red-600 hover:text-red-700 dark:text-red-400"
                              aria-label="Hapus transaksi"
                              disabled={isActionDisabled}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
            </TableBody>
          </Table>
        </div>

        {!isLoading && transactions?.length === 0 && (
          <EmptyPage
            btnText={hasActiveFilter ? "Reset Pencarian & Filter" : "Tambah Transaksi"}
            title={hasActiveFilter ? "Transaksi tidak ditemukan" : "Belum ada transaksi"}
            description={
              hasActiveFilter
                ? "Tidak ada transaksi yang cocok dengan pencarian atau filter yang dipilih."
                : "Kamu belum ada transaksi. Mulai buat transaksi dengan tekan tombol di bawah atau kanan atas"
            }
            onClick={() => {
              if (hasActiveFilter && onResetFilters) {
                onResetFilters();
              } else {
                openModal("transaction");
              }
            }}
          />
        )}

        {!isLoading && (
          <CompactPagination
            pagination={pagination}
            itemLabel="transaksi"
            isDisabled={isActionDisabled || isLoading}
            onPageChange={onPageChange}
            className="px-3.5 sm:px-6"
          />
        )}
      </Card>
    </>
  );
}
