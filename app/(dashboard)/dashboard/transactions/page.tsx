import TransactionPage from "@/components/transactions/TransactionPage";
import { serverGet } from "@/lib/api/server";
import { AuthMeResponse } from "@/lib/types/auth";
import type {
  TransactionInitialFilters,
  TransactionListResponse,
} from "@/lib/types/transaction";
import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Transaksi",
};

type SearchParams = Record<string, string | string[] | undefined>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function isValidDateParam(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime());
}

function parseTransactionFilters(
  searchParams: SearchParams
): TransactionInitialFilters {
  const search = firstParam(searchParams.q).trim();
  const rawType = firstParam(searchParams.type).trim().toLowerCase();
  const rawScope = firstParam(searchParams.scope).trim().toLowerCase();
  let start = firstParam(searchParams.start_date).trim();
  let end = firstParam(searchParams.end_date).trim();
  if (!isValidDateParam(start)) start = "";
  if (!isValidDateParam(end)) end = "";
  if (start && !end) end = start;
  if (!start && end) start = end;
  if (start && end && start > end) {
    const tmp = start;
    start = end;
    end = tmp;
  }
  const type =
    rawType === "income" || rawType === "expense" ? rawType : undefined;
  const scope =
    rawScope === "personal" || rawScope === "group" ? rawScope : undefined;
  return {
    ...(search ? { search } : {}),
    ...(type ? { type } : {}),
    ...(scope ? { scope } : {}),
    ...(start || end ? { range: { ...(start ? { start } : {}), ...(end ? { end } : {}) } } : {}),
  };
}

function buildTransactionQuery(filters: TransactionInitialFilters): string {
  const params = new URLSearchParams();
  params.set("page", "1");
  params.set("limit", "10");
  if (filters.search) params.set("q", filters.search);
  if (filters.type && filters.type !== "all") params.set("type", filters.type);
  if (filters.scope && filters.scope !== "all") {
    params.set("scope", filters.scope);
  }
  if (filters.range?.start) params.set("start_date", filters.range.start);
  if (filters.range?.end) params.set("end_date", filters.range.end);
  return `?${params.toString()}`;
}

const getTrx = async (filters: TransactionInitialFilters) => {
  const user = await serverGet<AuthMeResponse>("/auth/me");
  const res = await serverGet<TransactionListResponse>(
    `/transactions/user/${user.data.id}${buildTransactionQuery(filters)}`
  );
  return { ...res, userId: user.data.id };
};

const page = async ({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) => {
  const filters = parseTransactionFilters((await searchParams) ?? {});
  const {
    data: transactions,
    summary,
    pagination,
    period,
    userId,
  } = await getTrx(filters);
  return (
    <div>
      <TransactionPage
        key={JSON.stringify(filters)}
        initialFilters={filters}
        initialUserId={userId}
        data={transactions}
        summary={summary}
        pagination={pagination}
        initialPeriod={period}
      />
    </div>
  );
};

export default page;
