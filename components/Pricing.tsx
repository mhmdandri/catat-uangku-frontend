import { ArrowRight, Check, Sparkles, User, Users } from "lucide-react";
import Link from "next/link";
import React from "react";

const plans = [
  {
    name: "Pribadi",
    badge: "Cocok untuk harian",
    icon: User,
    price: "Rp 0",
    period: "Gratis selamanya",
    description:
      "Kelola pemasukan, pengeluaran, dan saldo harianmu tanpa batas dan tanpa iklan.",
    highlighted: false,
    ctaLabel: "Mulai Gratis",
    ctaHref: "/auth?sign=register",
    features: [
      "Catat pemasukan, pengeluaran, & transfer tanpa batas",
      "Multi-rekening (Bank, E-Wallet, Tunai) + sembunyikan saldo",
      "Kategori transaksi kustom dengan ikon & warna",
      "Laporan keuangan 6 bulan, grafik kategori, & Export CSV",
      "Akses responsif di desktop maupun mobile (Light & Dark mode)",
    ],
  },
  {
    name: "Grup & Kolaborasi",
    badge: "Termasuk Gratis",
    icon: Users,
    price: "Rp 0",
    period: "Gratis selamanya",
    description:
      "Semua fitur pribadi ditambah ruang kolaborasi untuk keuangan keluarga, komunitas, atau tim.",
    highlighted: true,
    ctaLabel: "Buat Grup Sekarang",
    ctaHref: "/auth?sign=register",
    features: [
      "Semua fitur paket Pribadi",
      "Buat & kelola grup keuangan bersama tanpa biaya tambahan",
      "Undang anggota via email atau kode undangan instan",
      "Atur peran anggota (Owner, Admin, Member)",
      "Laporan arus kas grup, kontribusi per anggota, & Export CSV",
      "Notifikasi real-time untuk undangan & aktivitas transaksi grup",
    ],
  },
];

const Pricing = () => {
  return (
    <section
      id="pricing"
      className="scroll-mt-20 bg-white dark:bg-zinc-950 transition-colors px-4 sm:px-6 lg:px-8 py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-10 sm:mb-12 lg:mb-16 max-w-2xl text-center">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-3.5 py-1 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Harga Transparan
          </span>
          <h2 className="mb-3 sm:mb-4 text-2xl sm:text-3xl lg:text-4xl text-zinc-900 dark:text-zinc-100">
            100% Gratis untuk Pribadi &amp; Grup
          </h2>
          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400">
            Nikmati seluruh fitur pencatatan keuangan Natakas tanpa biaya
            langganan dan tanpa iklan.
          </p>
        </div>

        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-2 lg:gap-8">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`relative flex flex-col justify-between rounded-2xl border p-6 sm:p-8 transition ${
                plan.highlighted
                  ? "border-emerald-500 bg-emerald-50/40 dark:border-emerald-500/70 dark:bg-emerald-950/20 shadow-lg"
                  : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 shadow-sm"
              }`}
            >
              <div>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`rounded-xl p-2.5 ${
                        plan.highlighted
                          ? "bg-emerald-600 text-white"
                          : "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400"
                      }`}
                    >
                      <plan.icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                      {plan.name}
                    </h3>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      plan.highlighted
                        ? "bg-emerald-600 text-white"
                        : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    {plan.badge}
                  </span>
                </div>

                <p className="mb-6 text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
                  {plan.description}
                </p>

                <div className="mb-6 flex items-baseline gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-6">
                  <span className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {plan.price}
                  </span>
                  <span className="text-sm text-zinc-500 dark:text-zinc-400">
                    / {plan.period}
                  </span>
                </div>

                <ul className="mb-8 space-y-3">
                  {plan.features.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm sm:text-base text-zinc-700 dark:text-zinc-300"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={plan.ctaHref}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm sm:text-base font-medium transition ${
                  plan.highlighted
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "border border-emerald-600 text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                }`}
              >
                {plan.ctaLabel}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Pricing;
