import type {
  GroupReport,
  PersonalReport,
  ReportPeriod,
} from "@/lib/types/report";

const escapeCsvCell = (value: string | number | null | undefined): string => {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const toCsvRow = (cells: Array<string | number | null | undefined>): string =>
  cells.map(escapeCsvCell).join(",");

const sanitizeFilename = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "laporan";

export function exportFinancialReportCsv(params: {
  title: string;
  period: ReportPeriod;
  report: PersonalReport | GroupReport;
}) {
  const { title, period, report } = params;
  const rows: string[] = [];

  rows.push(toCsvRow(["Laporan Keuangan", title]));
  rows.push(
    toCsvRow(["Periode", `${period.label} (${period.start_date} s/d ${period.end_date})`])
  );
  rows.push("");

  rows.push(toCsvRow(["RINGKASAN"]));
  rows.push(toCsvRow(["Mata Uang", report.summary.currency]));
  rows.push(toCsvRow(["Saldo Total", report.summary.total_balance]));
  rows.push(toCsvRow(["Total Pemasukan", report.summary.total_income]));
  rows.push(toCsvRow(["Total Pengeluaran", report.summary.total_expense]));
  rows.push(toCsvRow(["Arus Kas Bersih", report.summary.net_cashflow]));
  rows.push(toCsvRow(["Rasio Tabungan (%)", report.summary.saving_rate]));
  rows.push(toCsvRow(["Jumlah Transaksi", report.summary.transaction_count]));
  rows.push("");

  rows.push(toCsvRow(["PENGELUARAN PER KATEGORI"]));
  rows.push(toCsvRow(["Kategori", "Jumlah Transaksi", "Nominal", "Persentase (%)"]));
  for (const cat of report.expense_by_category) {
    rows.push(toCsvRow([cat.name, cat.transaction_count, cat.amount, cat.percentage]));
  }
  rows.push("");

  rows.push(toCsvRow(["PEMASUKAN PER KATEGORI"]));
  rows.push(toCsvRow(["Kategori", "Jumlah Transaksi", "Nominal", "Persentase (%)"]));
  for (const cat of report.income_by_category) {
    rows.push(toCsvRow([cat.name, cat.transaction_count, cat.amount, cat.percentage]));
  }
  rows.push("");

  rows.push(toCsvRow(["REKENING"]));
  rows.push(toCsvRow(["Nama Rekening", "Tipe", "Mata Uang", "Pemasukan", "Pengeluaran", "Saldo"]));
  for (const acc of report.accounts) {
    rows.push(
      toCsvRow([acc.name, acc.type, acc.currency, acc.income, acc.expense, acc.balance])
    );
  }
  rows.push("");

  if ("member_breakdown" in report && report.member_breakdown.length > 0) {
    rows.push(toCsvRow(["KONTRIBUSI ANGGOTA GRUP"]));
    rows.push(
      toCsvRow(["Nama", "Email", "Peran", "Jumlah Transaksi", "Pemasukan", "Pengeluaran", "Selisih"])
    );
    for (const member of report.member_breakdown) {
      rows.push(
        toCsvRow([
          member.name,
          member.email,
          member.role,
          member.transaction_count,
          member.total_income,
          member.total_expense,
          member.net_contribution,
        ])
      );
    }
    rows.push("");
  }

  rows.push(toCsvRow(["RINCIAN TRANSAKSI"]));
  rows.push(toCsvRow(["Tanggal", "Judul", "Deskripsi", "Kategori", "Rekening", "Tipe", "Transfer", "Nominal"]));
  for (const tx of report.transactions) {
    rows.push(
      toCsvRow([
        tx.date,
        tx.title,
        tx.description ?? "",
        tx.category?.name ?? "",
        tx.transaction_lines?.[0]?.account_name ?? "",
        tx.type === "income" ? "Pemasukan" : "Pengeluaran",
        tx.is_transfer ? "Ya" : "Tidak",
        Math.abs(tx.total_amount ?? 0),
      ])
    );
  }

  const csvContent = `\uFEFF${rows.join("\r\n")}`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `laporan-${sanitizeFilename(title)}-${period.start_date}-${period.end_date}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
