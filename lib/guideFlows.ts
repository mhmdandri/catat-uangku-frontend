export type GuideStep = {
  target: string;
  label: string;
  /** Halaman tempat langkah ini berlaku; jika user pindah halaman, panduan ulang dari langkah awal. */
  route?: string;
};

export type GuideFlow = {
  id: string;
  steps: GuideStep[];
  /** Langkah khusus layar kecil (mobile/tablet), menggantikan steps. */
  mobileSteps?: GuideStep[];
};

export const GUIDE_FLOWS: Record<string, GuideFlow> = {
  export_report: {
    id: "export_report",
    steps: [
      { target: "nav-reports", label: "Buka menu Laporan" },
      {
        target: "export-csv",
        label: "Klik Export CSV",
        route: "/dashboard/reports",
      },
    ],
    mobileSteps: [
      { target: "nav-more", label: "Buka menu Lainnya" },
      { target: "nav-reports", label: "Pilih menu Laporan" },
      {
        target: "export-csv",
        label: "Klik Export CSV",
        route: "/dashboard/reports",
      },
    ],
  },
  add_expense: {
    id: "add_expense",
    steps: [
      { target: "nav-transactions", label: "Buka menu Transaksi" },
      {
        target: "add-transaction-action",
        label: "Klik Tambah Transaksi",
        route: "/dashboard/transactions",
      },
      {
        target: "transaction-tab-expense",
        label: "Pilih Pengeluaran",
        route: "/dashboard/transactions",
      },
      {
        target: "transaction-fields",
        label: "Isi nominal, rekening, kategori & tanggal",
        route: "/dashboard/transactions",
      },
      {
        target: "transaction-save",
        label: "Isi nominal & rekening, lalu klik Save changes",
        route: "/dashboard/transactions",
      },
    ],
    mobileSteps: [
      { target: "nav-transactions", label: "Buka menu Transaksi" },
      { target: "fab-open", label: "Ketuk tombol +", route: "/dashboard/transactions" },
      {
        target: "fab-option-expense",
        label: "Pilih Pengeluaran",
        route: "/dashboard/transactions",
      },
      {
        target: "transaction-fields",
        label: "Isi nominal, rekening, kategori & tanggal",
        route: "/dashboard/transactions",
      },
      {
        target: "transaction-save",
        label: "Isi nominal & rekening, lalu klik Save changes",
        route: "/dashboard/transactions",
      },
    ],
  },
  add_income: {
    id: "add_income",
    steps: [
      { target: "nav-transactions", label: "Buka menu Transaksi" },
      {
        target: "add-transaction-action",
        label: "Klik Tambah Transaksi",
        route: "/dashboard/transactions",
      },
      {
        target: "transaction-tab-income",
        label: "Pilih Pemasukan",
        route: "/dashboard/transactions",
      },
      {
        target: "transaction-fields",
        label: "Isi nominal, rekening, kategori & tanggal",
        route: "/dashboard/transactions",
      },
      {
        target: "transaction-save",
        label: "Isi nominal & rekening, lalu klik Save changes",
        route: "/dashboard/transactions",
      },
    ],
    mobileSteps: [
      { target: "nav-transactions", label: "Buka menu Transaksi" },
      { target: "fab-open", label: "Ketuk tombol +", route: "/dashboard/transactions" },
      {
        target: "fab-option-income",
        label: "Pilih Pemasukan",
        route: "/dashboard/transactions",
      },
      {
        target: "transaction-fields",
        label: "Isi nominal, rekening, kategori & tanggal",
        route: "/dashboard/transactions",
      },
      {
        target: "transaction-save",
        label: "Isi nominal & rekening, lalu klik Save changes",
        route: "/dashboard/transactions",
      },
    ],
  },
  transfer: {
    id: "transfer",
    steps: [
      { target: "nav-transactions", label: "Buka menu Transaksi" },
      {
        target: "transfer-action",
        label: "Klik Transfer",
        route: "/dashboard/transactions",
      },
      {
        target: "transfer-fields",
        label: "Pilih rekening asal & tujuan, isi nominal",
        route: "/dashboard/transactions",
      },
      {
        target: "transfer-submit",
        label: "Klik Kirim Transfer",
        route: "/dashboard/transactions",
      },
    ],
    mobileSteps: [
      { target: "nav-transactions", label: "Buka menu Transaksi" },
      { target: "fab-open", label: "Ketuk tombol +", route: "/dashboard/transactions" },
      {
        target: "fab-option-transfer",
        label: "Pilih Transfer",
        route: "/dashboard/transactions",
      },
      {
        target: "transfer-fields",
        label: "Pilih rekening asal & tujuan, isi nominal",
        route: "/dashboard/transactions",
      },
      {
        target: "transfer-submit",
        label: "Klik Kirim Transfer",
        route: "/dashboard/transactions",
      },
    ],
  },
  create_account: {
    id: "create_account",
    steps: [
      { target: "nav-accounts", label: "Buka menu Rekening" },
      {
        target: "add-account-action",
        label: "Klik Tambah Rekening",
        route: "/dashboard/accounts",
      },
      {
        target: "account-fields",
        label: "Isi nama & saldo rekening",
        route: "/dashboard/accounts",
      },
      {
        target: "account-save",
        label: "Klik Tambah Rekening",
        route: "/dashboard/accounts",
      },
    ],
    mobileSteps: [
      { target: "nav-accounts", label: "Buka menu Rekening" },
      { target: "fab-open", label: "Ketuk tombol +", route: "/dashboard/accounts" },
      {
        target: "fab-option-add-account",
        label: "Pilih Tambah Rekening",
        route: "/dashboard/accounts",
      },
      {
        target: "account-fields",
        label: "Isi nama & saldo rekening",
        route: "/dashboard/accounts",
      },
      {
        target: "account-save",
        label: "Klik Tambah Rekening",
        route: "/dashboard/accounts",
      },
    ],
  },
  create_group: {
    id: "create_group",
    steps: [
      { target: "nav-groups", label: "Buka menu Grup" },
      {
        target: "add-group-action",
        label: "Klik Buat Grup Baru",
        route: "/dashboard/groups",
      },
      {
        target: "group-fields",
        label: "Isi nama & tipe grup",
        route: "/dashboard/groups",
      },
      {
        target: "group-save",
        label: "Klik Buat Grup",
        route: "/dashboard/groups",
      },
    ],
    mobileSteps: [
      { target: "nav-more", label: "Buka menu Lainnya" },
      { target: "nav-groups", label: "Pilih menu Grup" },
      { target: "fab-open", label: "Ketuk tombol +", route: "/dashboard/groups" },
      {
        target: "fab-option-add-group",
        label: "Pilih Buat Grup",
        route: "/dashboard/groups",
      },
      {
        target: "group-fields",
        label: "Isi nama & tipe grup",
        route: "/dashboard/groups",
      },
      {
        target: "group-save",
        label: "Klik Buat Grup",
        route: "/dashboard/groups",
      },
    ],
  },
  split_bill: {
    id: "split_bill",
    steps: [
      { target: "nav-split-bills", label: "Buka menu Split Bill" },
      {
        target: "create-split-bill",
        label: "Klik Buat Split Bill",
        route: "/dashboard/split-bills",
      },
      {
        target: "split-bill-fields",
        label: "Isi judul, tanggal & anggota tagihan",
        route: "/dashboard/split-bills",
      },
      {
        target: "split-bill-save",
        label: "Klik Simpan Split Bill",
        route: "/dashboard/split-bills",
      },
    ],
    mobileSteps: [
      { target: "nav-more", label: "Buka menu Lainnya" },
      { target: "nav-split-bills", label: "Pilih menu Split Bill" },
      {
        target: "create-split-bill",
        label: "Klik Buat Split Bill",
        route: "/dashboard/split-bills",
      },
      {
        target: "split-bill-fields",
        label: "Isi judul, tanggal & anggota tagihan",
        route: "/dashboard/split-bills",
      },
      {
        target: "split-bill-save",
        label: "Klik Simpan Split Bill",
        route: "/dashboard/split-bills",
      },
    ],
  },
  change_password: {
    id: "change_password",
    steps: [
      { target: "profile-menu", label: "Buka menu akun (foto profil)" },
      { target: "profile-link", label: "Pilih Profile" },
      {
        target: "profile-tab-security",
        label: "Buka tab Keamanan",
        route: "/dashboard/profile",
      },
      {
        target: "profile-change-password",
        label: "Klik Ubah Password",
        route: "/dashboard/profile",
      },
    ],
  },
  personalize_buddy: {
    id: "personalize_buddy",
    steps: [
      { target: "profile-menu", label: "Buka menu akun (foto profil)" },
      { target: "profile-link", label: "Pilih Profile" },
      {
        target: "profile-tab-buddy",
        label: "Buka tab Nata Buddy",
        route: "/dashboard/profile",
      },
      {
        target: "profile-buddy-save",
        label: "Atur tampilan Buddy lalu klik Simpan Pengaturan Buddy",
        route: "/dashboard/profile",
      },
    ],
  },
  scan_receipt: {
    id: "scan_receipt",
    steps: [
      { target: "nav-assistant", label: "Buka menu Nata AI" },
      {
        target: "scan-receipt",
        label: "Klik ikon Scan Struk lalu pilih Kamera atau Galeri",
        route: "/dashboard/assistant",
      },
      {
        target: "send-message",
        label: "Periksa foto lalu kirim ke Nata",
        route: "/dashboard/assistant",
      },
    ],
  },
};

export function getGuideFlow(id: string | null | undefined): GuideFlow | null {
  if (!id) return null;
  return GUIDE_FLOWS[id] ?? null;
}

export function getGuideSteps(flow: GuideFlow, isMobile: boolean): GuideStep[] {
  if (isMobile && flow.mobileSteps?.length) return flow.mobileSteps;
  return flow.steps;
}

/**
 * Deteksi intent pertanyaan "cara ..." dari user ke flow panduan yang cocok.
 * Hanya untuk pertanyaan how-to; pertanyaan data keuangan biasa tidak memicu.
 */
export function matchGuideFlow(rawText: string): string | null {
  const t = rawText.toLowerCase().replace(/\s+/g, " ").trim();
  if (!t) return null;
  const howTo =
    /(cara|gimana|bagaimana|dimana|di mana|langkah|tutorial|pandu|arahkan)/i.test(
      t
    );
  const actionIntent =
    /(mau|ingin|pengen|pingin)\s+(buat|bikin|tambah|catat|ganti|ubah|atur|personalisasi|export|ekspor|unduh|download|scan|foto|bagi)/i.test(
      t
    );
  if (!howTo && !actionIntent) return null;

  if (/(ganti|ubah|reset|memperbarui|perbarui).*(password|sandi|kata sandi)/i.test(t)) {
    return "change_password";
  }
  if (
    /(personalisasi|kustom|custom|ganti|ubah|atur).*(nata|buddy|maskot|avatar|penampilan|bulu mata)/i.test(
      t
    ) ||
    /(nata|buddy).*(personalisasi|kustom|penampilan|bulu mata|tampilan)/i.test(t)
  ) {
    return "personalize_buddy";
  }
  if (
    /(export|ekspor|unduh|download|csv)/i.test(t) &&
    /(laporan|report)/i.test(t)
  ) {
    return "export_report";
  }
  if (/(split ?bill|patungan|bagi tagihan)/i.test(t)) {
    return "split_bill";
  }
  if (/(grup|group)/i.test(t) && /(buat|bikin|tambah|new|baru)/i.test(t)) {
    return "create_group";
  }
  if (/(rekening|akun)/i.test(t) && /(tambah|buat|bikin|baru)/i.test(t)) {
    return "create_account";
  }
  if (/(transfer|pindah saldo)/i.test(t)) {
    return "transfer";
  }
  if (/pengeluaran/i.test(t) && /(tambah|buat|bikin|catat|input)/i.test(t)) {
    return "add_expense";
  }
  if (/pemasukan|pendapatan/i.test(t) && /(tambah|buat|bikin|catat|input)/i.test(t)) {
    return "add_income";
  }
  if (/(scan|pindai|foto|upload|unggah)/i.test(t) && /(struk|nota|receipt)/i.test(t)) {
    return "scan_receipt";
  }
  return null;
}
