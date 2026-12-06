import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

function SummaryStatCardSkeleton() {
  return (
    <Card className="shadow-sm">
      <CardContent className="p-5 sm:p-6">
        <div className="mb-2 flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-5 w-5 rounded" />
        </div>
        <Skeleton className="h-8 w-24 sm:w-32" />
        <Skeleton className="mt-2 h-3 w-20" />
      </CardContent>
    </Card>
  );
}

/** Loading skeleton matching GroupSummaryCards, GroupSearchCard, and GroupListView cards. */
export function GroupListSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="hidden gap-4 sm:gap-6 md:grid md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <SummaryStatCardSkeleton key={idx} />
        ))}
      </div>

      <Card className="shadow-sm">
        <CardContent>
          <Skeleton className="h-9 w-full lg:max-w-md" />
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Card key={idx} className="shadow-sm">
            <CardContent className="p-5 sm:p-6">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-5 w-32" />
                      <Skeleton className="h-5 w-14 rounded-full" />
                    </div>
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                </div>
                <Skeleton className="h-5 w-5 shrink-0 rounded" />
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3.5 w-8" />
                </div>
                <div className="flex items-center justify-between">
                  <Skeleton className="h-3.5 w-20" />
                  <Skeleton className="h-3.5 w-14" />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t pt-4">
                <div className="flex -space-x-2">
                  {[0, 1, 2].map((avatarIdx) => (
                    <Skeleton
                      key={avatarIdx}
                      className="h-8 w-8 rounded-full border-2 border-background"
                    />
                  ))}
                </div>
                <Skeleton className="h-4 w-20" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

/** Loading skeleton matching GroupDetailView workspace sections. */
export function GroupDetailSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid gap-3 sm:gap-6 grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className={`rounded-xl border border-border bg-card shadow-sm ${
              idx === 0 ? "col-span-2 p-4 sm:p-6 lg:col-span-1" : "p-3.5 sm:p-6"
            }`}
          >
            <div className="mb-2 flex items-center justify-between gap-1.5">
              <Skeleton className="h-4 w-24 sm:w-28" />
              <Skeleton className="h-4 w-4 sm:h-5 sm:w-5 rounded" />
            </div>
            <Skeleton
              className={
                idx === 0
                  ? "h-8 w-40"
                  : "h-6 sm:h-8 w-full max-w-28 sm:max-w-40"
              }
            />
            <Skeleton className="mt-1.5 h-3 w-20" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
          <div className="mb-3 sm:mb-4">
            <Skeleton className="h-5 w-32" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/80 p-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-12" />
                  </div>
                </div>
                <Skeleton className="h-4 w-20 shrink-0" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 sm:p-6 shadow-sm">
          <div className="mb-3 sm:mb-4">
            <Skeleton className="h-5 w-48" />
          </div>
          <div className="flex h-60 items-center justify-center sm:h-[300px]">
            <Skeleton className="h-44 w-44 rounded-full" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        <Card className="gap-4 py-4 shadow-sm sm:gap-5 sm:py-6 lg:col-span-2">
          <CardHeader className="flex w-full flex-col items-stretch gap-3 px-4 sm:px-6">
            <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center justify-between gap-2 sm:justify-start">
                <Skeleton className="h-5 w-32" />
              </div>
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                <Skeleton className="h-8 w-full rounded-md sm:w-24" />
                <Skeleton className="h-8 w-full rounded-md sm:w-24" />
              </div>
            </div>
            <div className="grid w-full grid-cols-3 gap-1 rounded-lg bg-muted/60 p-1 sm:inline-flex sm:w-fit">
              {[0, 1, 2].map((tabIdx) => (
                <Skeleton key={tabIdx} className="h-8 w-full sm:w-20" />
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 px-4 sm:space-y-3 sm:px-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="flex flex-col gap-2.5 rounded-xl border border-border/80 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-3.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-3/5 max-w-44" />
                    <Skeleton className="h-3 w-4/5 max-w-60" />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
                  <Skeleton className="h-3 w-20 sm:hidden" />
                  <Skeleton className="h-4 w-24 shrink-0" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="gap-4 py-4 shadow-sm sm:gap-5 sm:py-6 lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 px-4 pb-1 sm:px-6">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-8 w-20 rounded-md" />
          </CardHeader>
          <CardContent className="space-y-2.5 px-4 sm:space-y-3 sm:px-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 rounded-xl border border-border/70 p-2.5 sm:p-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                </div>
                <Skeleton className="h-5 w-14 shrink-0 rounded-full" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
