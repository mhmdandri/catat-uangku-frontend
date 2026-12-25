import AccountPage from "@/components/accounts/AccountPage";
import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Rekening",
};

const page = async () => {
  return (
    <div>
      <AccountPage />
    </div>
  );
};

export default page;
