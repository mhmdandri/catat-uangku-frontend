# Nata AI Assistant & Scan Struk OCR (Frontend Web)

Dokumentasi singkat integrasi **Nata AI Assistant** dan **Scan Struk Lokal (`tesseract.js`)** pada `catat-uangku-frontend`.

## Lokasi Komponen & State

| File | Peran |
|---|---|
| `app/api/assistant/chat/route.ts` | BFF proxy `POST /assistant/chat` ke backend Go (meneruskan body JSON & auth cookie) |
| `app/(dashboard)/dashboard/assistant/page.tsx` | Halaman penuh **Nata AI** (tanpa scroll luar) |
| `components/assistant/NataFloatingWidget.tsx` | Widget chat melayang di semua halaman dashboard kecuali `/dashboard/assistant` (otomatis berubah jadi *bottom sheet* di mobile) |
| `components/assistant/NataAssistantChat.tsx` | UI chat terpadu, emosi avatar header, fake streaming (*typewriter*), menu scan struk (kamera/galeri/`Ctrl+V`), lightbox preview foto struk, multi-draf kartu, dan tombol *quick link* |
| `components/assistant/TransactionApprovalCard.tsx` | Kartu konfirmasi pemasukan/pengeluaran (format ribuan `Rp`, validasi rekening wajib, akhiran `[via Nata]` di judul, memicu `useDataSyncStore` & reaksi Nata Buddy) |
| `components/assistant/TransferApprovalCard.tsx` | Kartu konfirmasi transfer antar rekening (validasi rekening asal ≠ tujuan, tanggal hari ini memakai jam server aktual) |
| `lib/receiptOcr.ts` | OCR lokal di browser memakai `tesseract.js` (`ind` + `eng`) dengan singleton worker, grayscale/contrast preprocessing, progress monotonik, dan timeout ramah |
| `lib/types/assistant.ts` | Tipe pesan, action transaksi/transfer, `QuickLink`, `BuddyAIEmotion`, dan `BuddyAIState` |
| `store/useAssistantStore.ts` | State chat bersama yang di-persist ke `localStorage` (`natakas-nata-assistant`, maks 40 pesan, dibersihkan & `URL.revokeObjectURL` saat reset/logout) |
| `store/useDataSyncStore.ts` | Counter sinkronisasi ringan (`dataVersion`) agar **Dashboard**, **Transaksi**, **Rekening**, dan **Laporan** otomatis refetch saat draf disetujui |

## Fitur Utama UX
- **Emosi Dinamis (`NataBuddyAvatar`):** `thinking`, `searching` (membaca struk), `typing`, serta emosi konteks balasan (`happy`, `balanced`, `empathetic`, `cautious`, `confused`).
- **Fake Streaming:** teks balasan muncul bertahap (*typewriter*) setelah respons backend diterima; klik gelembung untuk langsung menampilkan teks penuh.
- **Scan Struk Lokal (0 beban server):**
  - Berjalan 100% di browser user dengan `tesseract.js` (`["ind", "eng"]`).
  - Mendukung **Ambil Foto (Kamera)** (`capture="environment"`), **Pilih File / Galeri**, dan **paste screenshot (`Ctrl+V` / `Cmd+V`)**.
  - Teks mentah `[HASIL OCR STRUK]` disembunyikan dari tampilan chat; user melihat thumbnail foto lokal (klik untuk zoom di *lightbox*).
  - Foto lokal **tidak diupload ke server** dan **tidak disimpan di `localStorage`**.
  - Worker di-reuse (singleton) agar scan ke-2 dst. jauh lebih cepat, dengan progress monotonik (`0–100%`) dan timeout ramah (`25s` init / `20s` recognize).
- **Multi-draf Approval Card:** satu pesan dapat memunculkan beberapa kartu transaksi/transfer dengan status `pending | saved | cancelled` independen.
- **Mobile Layout:** tab **`Nata AI`** di `BottomTabs`, tombol `+` otomatis tersembunyi saat widget terbuka, dan tombol Nata otomatis tersembunyi saat menu `+` terbuka.

## Pengembangan Lokal via HP (LAN)

Untuk membuka dev server Next.js dari HP di Wi-Fi yang sama:
1. Tambahkan IP LAN laptop ke `ALLOWED_DEV_ORIGINS` di `.env.local` (contoh: `ALLOWED_DEV_ORIGINS=192.168.1.10`).
2. Jalankan frontend dengan:
   ```bash
   npm run dev -- -H 0.0.0.0
   ```
3. Pastikan origin tersebut juga ada di `CORS_ALLOWED_ORIGINS` pada `.env.local` backend Go.
