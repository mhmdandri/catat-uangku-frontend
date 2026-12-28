import type { Metadata } from "next";
import { SplitBillsPage } from "@/components/split-bill/SplitBillsPage";

export const metadata: Metadata = {
  title: "Split Bill | Natakas",
  description: "Bagi tagihan rata atau per item bareng teman dengan mudah.",
};

export default function SplitBillsRoutePage() {
  return <SplitBillsPage />;
}
