import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={
              i === 0
                ? "rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 p-4 sm:p-6 shadow-sm"
                : "rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm"
            }
          >
            <div className="mb-2 flex items-center justify-between gap-1.5">
              <Skeleton
                className={
                  i === 0 ? "h-4 w-28 bg-white/25" : "h-4 w-28"
                }
              />
              <Skeleton
                className={
                  i === 0 ? "h-5 w-5 rounded bg-white/25" : "h-5 w-5 rounded"
                }
              />
            </div>
            <Skeleton
              className={
                i === 0 ? "h-8 w-40 bg-white/25" : "h-8 w-40"
              }
            />
            <Skeleton
              className={
                i === 0 ? "mt-2 h-3 w-20 bg-white/25" : "mt-2 h-3 w-20"
              }
            />
          </div>
        ))}
      </div>

      <Card className="shadow-sm">
        <CardContent className="pt-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <Skeleton className="h-10 w-full lg:max-w-md" />
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-9 w-24" />
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <div className="overflow-x-auto">
          <div className="min-w-[920px] space-y-3 px-4 py-4">
            <div className="grid grid-cols-[140px_1fr_140px_140px_140px_120px] items-center gap-3 rounded-lg bg-muted/60 px-3 py-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-20 justify-self-end" />
              <Skeleton className="h-4 w-16 justify-self-end" />
            </div>

            {[...Array(5)].map((_, idx) => (
              <div
                key={idx}
                className="grid grid-cols-[140px_1fr_140px_140px_140px_120px] items-center gap-3 rounded-lg border border-border/60 bg-muted/30 px-3 py-3"
              >
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4 rounded-full" />
                  <Skeleton className="h-4 w-24" />
                </div>

                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>

                <Skeleton className="h-7 w-24 rounded-full" />
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-5 w-24 justify-self-end" />

                <div className="flex justify-end gap-2">
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
