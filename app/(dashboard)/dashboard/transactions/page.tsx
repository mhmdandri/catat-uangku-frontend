import TransactionPage from "@/components/transactions/TransactionPage";
import { serverGet } from "@/lib/api/server";
import { AuthMeResponse } from "@/lib/types/auth";
import type { TransactionListResponse } from "@/lib/types/transaction";
import React from "react";

const getTrx = async () => {
  const user = await serverGet<AuthMeResponse>("/auth/me");
  const res = await serverGet<TransactionListResponse>(
    `/transactions/user/${user.data.id}?page=1&limit=5`
  );
  return res;
};

const page = async () => {
  const { data: transactions, summary, pagination } = await getTrx();
  return (
    <div>
      <TransactionPage
        data={transactions}
        summary={summary}
        pagination={pagination}
      />
    </div>
  );
};

export default page;
