import {
  ArrowRightLeft,
  BarChart3,
  Bell,
  CreditCard,
  ShieldCheck,
  Users,
} from "lucide-react";
import React from "react";

const Features = () => {
  const features = [
    {
      icon: ArrowRightLeft,
      title: "Transaksi & Transfer",
      description:
        "Catat pemasukan, pengeluaran, dan transfer antar rekening dengan kategori berkode warna, pencarian cepat, serta filter tanggal.",
    },
    {
      icon: CreditCard,
      title: "Multi-Rekening & Saldo",
      description:
        "Kelola rekening Bank, E-Wallet, dan Tunai dalam satu dashboard lengkap dengan opsi sembunyikan saldo untuk menjaga privasi.",
    },
    {
      icon: Users,
      title: "Keuangan Grup Bersama",
      description:
        "Atur kas keluarga, tim, atau patungan. Undang anggota lewat email atau kode undangan dengan peran Owner, Admin, dan Member.",
    },
    {
      icon: BarChart3,
      title: "Laporan & Export CSV",
      description:
        "Pantau tren arus kas 6 bulan, distribusi pengeluaran per kategori, kontribusi anggota grup, dan unduh laporan CSV kapan saja.",
    },
    {
      icon: Bell,
      title: "Notifikasi Aktivitas",
      description:
        "Terima notifikasi langsung saat ada undangan grup masuk, anggota baru bergabung, atau pembaruan transaksi di grup.",
    },
    {
      icon: ShieldCheck,
      title: "Aman & Login Fleksibel",
      description:
        "Masuk memakai email terverifikasi atau akun Google, dilengkapi perlindungan anti-bot dan manajemen sesi yang aman.",
    },
  ];

  return (
    <section
      id="features"
      className="scroll-mt-20 bg-white dark:bg-zinc-950 transition-colors
    px-4 sm:px-6 lg:px-8
    py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 sm:mb-12 lg:mb-16 text-center">
          <h2 className="mb-3 sm:mb-4 text-2xl sm:text-3xl lg:text-4xl text-zinc-900 dark:text-zinc-100">
            Fitur Lengkap untuk Mengelola Keuanganmu
          </h2>
          <p className="text-base sm:text-lg lg:text-xl text-zinc-600 dark:text-zinc-400">
            Semua yang kamu butuhkan untuk mengelola keuangan pribadi maupun
            grup dalam satu aplikasi
          </p>
        </div>
        <div className="grid gap-5 sm:gap-6 lg:gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group rounded-2xl border border-zinc-200 dark:border-zinc-800
            bg-white dark:bg-zinc-900
            p-5 sm:p-6 lg:p-8
            transition hover:border-emerald-300 hover:shadow-lg dark:hover:border-emerald-600"
            >
              <div
                className="mb-3 sm:mb-4 inline-block rounded-xl
              bg-emerald-100 dark:bg-emerald-900/40
              p-2.5 sm:p-3
              group-hover:bg-emerald-600 transition"
              >
                <feature.icon className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-600 group-hover:text-white dark:text-emerald-400" />
              </div>

              <h3 className="mb-2 sm:mb-3 text-lg sm:text-xl text-zinc-900 dark:text-zinc-100">
                {feature.title}
              </h3>

              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
