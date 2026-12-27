import TransactionPage from "@/components/transactions/TransactionPage";
import { serverGet } from "@/lib/api/server";
import { AuthMeResponse } from "@/lib/types/auth";
import type { TransactionListResponse } from "@/lib/types/transaction";
import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Transaksi",
};

const getTrx = async () => {
  const user = await serverGet<AuthMeResponse>("/auth/me");
  const res = await serverGet<TransactionListResponse>(
    `/transactions/user/${user.data.id}?page=1&limit=10`
  );
  return { ...res, userId: user.data.id };
};

const page = async () => {
  const {
    data: transactions,
    summary,
    pagination,
    period,
    userId,
  } = await getTrx();
  return (
    <div>
      <TransactionPage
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
