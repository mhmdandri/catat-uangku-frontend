import {
  ArrowRight,
  ArrowRightLeft,
  BarChart3,
  CreditCard,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import React from "react";

const steps = [
  {
    step: "01",
    icon: UserPlus,
    title: "Daftar atau Masuk dengan Google",
    description:
      "Buat akun menggunakan email (verifikasi cepat) atau langsung masuk dengan akun Google dalam hitungan detik.",
  },
  {
    step: "02",
    icon: CreditCard,
    title: "Tambahkan Rekeningmu",
    description:
      "Buka menu Rekening lalu tambahkan akun Bank, E-Wallet, atau Tunai beserta saldo awalnya agar pencatatan langsung akurat.",
  },
  {
    step: "03",
    icon: ArrowRightLeft,
    title: "Catat Transaksi & Transfer",
    description:
      "Klik Tambah Transaksi untuk mencatat pemasukan, pengeluaran, atau transfer antar rekening lengkap dengan kategori pilihanmu.",
  },
  {
    step: "04",
    icon: BarChart3,
    title: "Pantau Laporan & Kelola Grup",
    description:
      "Analisis arus kas dan ekspor CSV di menu Laporan, atau buat grup bersama di menu Grup lalu undang anggota via email atau kode.",
  },
];

const Tutorial = () => {
  return (
    <section
      id="tutorial"
      className="scroll-mt-20 bg-gray-50 dark:bg-zinc-900/40 transition-colors px-4 sm:px-6 lg:px-8 py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-10 sm:mb-12 lg:mb-16 max-w-2xl text-center">
          <span className="mb-3 inline-block rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-3.5 py-1 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-300">
            Tutorial Singkat
          </span>
          <h2 className="mb-3 sm:mb-4 text-2xl sm:text-3xl lg:text-4xl text-zinc-900 dark:text-zinc-100">
            Cara Mulai Menggunakan Natakas
          </h2>
          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400">
            Hanya butuh 4 langkah sederhana untuk mulai merapikan keuangan
            pribadi maupun kas grup.
          </p>
        </div>

        <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((item) => (
            <div
              key={item.step}
              className="relative flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-sm transition hover:border-emerald-300 dark:hover:border-emerald-600"
            >
              <div className="mb-4 flex items-center justify-between">
                <div className="rounded-xl bg-emerald-100 dark:bg-emerald-900/40 p-2.5 text-emerald-600 dark:text-emerald-400">
                  <item.icon className="h-5 w-5" />
                </div>
                <span className="text-2xl font-bold text-emerald-600/25 dark:text-emerald-400/25 tabular-nums">
                  {item.step}
                </span>
              </div>
              <h3 className="mb-2 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {item.title}
              </h3>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/auth?sign=register"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-3 text-sm sm:text-base font-medium text-white transition hover:bg-emerald-700"
          >
            Coba Langsung Sekarang
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default Tutorial;
