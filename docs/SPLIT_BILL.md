# Split Bill (Frontend Web)

Antarmuka **Split Bill** mandiri di **`/dashboard/split-bills`** (terpisah dari fitur **Grup**) dengan **Scan Struk OCR + AI**, rincian **Per Item**, serta **link konfirmasi pembayaran mandiri sekali pakai** (`/split-bill/pay/[token]`).

## Lokasi File Utama

| File | Peran |
|---|---|
| `app/(dashboard)/dashboard/split-bills/page.tsx` | Halaman utama Split Bill |
| `app/split-bill/pay/[token]/page.tsx` | Halaman publik tanpa login untuk konfirmasi bayar peserta (`Transfer` + OCR atau `Cash`) |
| `components/split-bill/SplitBillsPage.tsx` | Summary cards, filter `Semua`/`Belum Lunas`/`Lunas`, daftar item per orang, expand rincian struk, status verifikasi, & tombol **`Salin Pesan` / `Kirim Ulang Link`** |
| `components/split-bill/SplitBillModal.tsx` | Modal buat Split Bill dengan banner **`Scan Struk (OCR + AI)`** (Kamera/File), mode **`Bagi Rata` / `Per Item`**, chip peserta multi-orang, pajak/service/diskon proporsional, peringatan selisih total OCR, & opsi catat pengeluaran rekening |
| `components/split-bill/SettleShareModal.tsx` | Modal **Tandai Lunas** dengan default kategori **`Split Bill`** & sync `useDataSyncStore` |
| `app/api/split-bills/**` & `app/api/public/split-bills/**` | BFF proxy ke endpoint backend |
| `lib/types/splitBill.ts` | Tipe TypeScript untuk Split Bill & pembayaran publik |

## Alur Singkat
1. Buat Split Bill lewat **`Scan Struk (OCR + AI)`** (Kamera/File) atau manual (`Bagi Rata` / `Per Item`).
2. `tesseract.js` membaca struk secara lokal di browser (`maxDim = 2000`, `preserve_interword_spaces = "1"`), lalu AI backend merapikan item, pajak, service, dan diskon.
3. Klik **`Salin Pesan`** di baris peserta untuk menyalin tagihan + link unik sekali pakai (`/split-bill/pay/<token>`, aktif 7 hari).
4. Peserta mengirim bukti **`Transfer`** (dicek nominalnya oleh OCR + AI) atau memilih **`Cash`**, lalu link otomatis kedaluwarsa.
5. Pembuat Split Bill menekan **`Tandai Lunas`** (opsional langsung catat pemasukan ke rekening dengan kategori **`Split Bill`**) — Dashboard, Transaksi, Rekening, dan Laporan otomatis ter-update lewat `useDataSyncStore`.
