import type { Metadata } from "next";
import NotificationsPage from "@/components/notifications/NotificationsPage";

export const metadata: Metadata = {
  title: "Notifikasi",
  description: "Lihat dan kelola notifikasi grup serta aktivitas akun Anda.",
};

export default function Page() {
  return <NotificationsPage />;
}
