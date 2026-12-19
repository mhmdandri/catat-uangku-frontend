import ReportsPage from "@/components/reports/ReportsPage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Laporan Keuangan",
};

export default function Page() {
  return <ReportsPage />;
}
