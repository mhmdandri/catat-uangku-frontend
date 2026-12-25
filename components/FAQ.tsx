"use client";

import { ChevronDown, HelpCircle } from "lucide-react";
import React, { useState } from "react";

const faqs = [
  {
    question: "Apakah Natakas benar-benar gratis digunakan?",
    answer:
      "Ya, Natakas 100% gratis tanpa iklan dan tanpa biaya langganan. Kamu bisa menggunakan seluruh fitur pencatatan transaksi, multi-rekening, laporan keuangan, hingga keuangan grup secara penuh.",
  },
  {
    question: "Bagaimana cara mengelola keuangan bersama di fitur Grup?",
    answer:
      "Setelah masuk ke dashboard, buka menu Grup lalu klik Buat Grup Baru. Kamu bisa menambahkan rekening grup, mencatat transaksi bersama, dan mengundang anggota melalui email atau kode undangan dengan peran Owner, Admin, atau Member.",
  },
  {
    question: "Jenis rekening apa saja yang didukung Natakas?",
    answer:
      "Natakas mendukung rekening Bank, E-Wallet, dan Tunai (Cash) beserta pilihan mata uang. Kamu juga bisa melakukan transfer antar rekening dan menyembunyikan tampilan saldo kapan saja untuk menjaga privasi.",
  },
  {
    question: "Apakah laporan keuangan bisa diunduh ke Excel / CSV?",
    answer:
      "Bisa. Di menu Laporan Keuangan, kamu dapat memilih periode (Bulan Ini, Bulan Lalu, 3 Bulan, Tahun Ini, atau rentang tanggal kustom) lalu menekan tombol Export CSV untuk laporan pribadi maupun masing-masing grup.",
  },
  {
    question: "Apakah bisa mendaftar dan masuk menggunakan akun Google?",
    answer:
      "Ya. Natakas mendukung login instan menggunakan akun Google maupun pendaftaran standar dengan email dan password yang dilengkapi verifikasi email serta fitur reset password.",
  },
  {
    question: "Bagaimana keamanan data keuangan saya di Natakas?",
    answer:
      "Data keuanganmu hanya bisa diakses oleh akunmu sendiri setelah login dan verifikasi. Catatan pribadi terpisah sepenuhnya dari catatan grup, sehingga anggota grup lain tidak dapat melihat saldo atau transaksi pribadimu.",
  },
];

const FAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="scroll-mt-20 bg-white dark:bg-zinc-950 transition-colors px-4 sm:px-6 lg:px-8 py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-4xl">
        <div className="mb-10 sm:mb-12 text-center">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 px-3.5 py-1 text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-300">
            <HelpCircle className="h-3.5 w-3.5" />
            FAQ
          </span>
          <h2 className="mb-3 sm:mb-4 text-2xl sm:text-3xl lg:text-4xl text-zinc-900 dark:text-zinc-100">
            Pertanyaan yang Sering Diajukan
          </h2>
          <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400">
            Jawaban cepat seputar fitur, penggunaan, dan keamanan di Natakas.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 transition"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left sm:px-6 sm:py-5"
                >
                  <span className="text-sm sm:text-base font-medium text-zinc-900 dark:text-zinc-100">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-zinc-500 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-emerald-600 dark:text-emerald-400" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-zinc-100 dark:border-zinc-800 px-5 py-4 text-sm sm:text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:px-6">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FAQ;
