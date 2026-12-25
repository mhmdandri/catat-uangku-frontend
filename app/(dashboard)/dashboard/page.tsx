import DashboardPage from "@/components/dashboard/DashboardPage";
import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "Dashboard",
};

const page = () => {
  return (
    <>
      <DashboardPage />
    </>
  );
};

export default page;
