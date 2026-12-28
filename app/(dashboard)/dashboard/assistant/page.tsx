import type { Metadata } from "next";
import { NataAssistantChat } from "@/components/assistant/NataAssistantChat";

export const metadata: Metadata = {
  title: "Nata AI | Natakas",
  description: "Asisten keuangan pribadi Natakas untuk cek arus kas dan mencatat transaksi dengan konfirmasi.",
};

export default function AssistantPage() {
  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-4xl flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <NataAssistantChat />
    </div>
  );
}
