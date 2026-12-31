# Nata AI Assistant & Scan Struk OCR (Frontend Web)

Dokumentasi singkat integrasi **Nata AI Assistant** dan **Scan Struk Lokal (`tesseract.js`)** pada `catat-uangku-frontend`.

## Lokasi Komponen & State

| File | Peran |
|---|---|
| `app/api/assistant/chat/route.ts` | BFF proxy `POST /assistant/chat` ke backend Go (meneruskan body JSON & auth cookie) |
| `app/(dashboard)/dashboard/assistant/page.tsx` | Halaman penuh **Nata AI** (tanpa scroll luar) |
| `components/assistant/NataFloatingWidget.tsx` | Widget chat melayang di semua halaman dashboard kecuali `/dashboard/assistant` (otomatis berubah jadi *bottom sheet* di mobile) |
| `components/assistant/NataAssistantChat.tsx` | UI chat terpadu, emosi avatar header, fake streaming (*typewriter*), menu scan struk (kamera live/galeri/`Ctrl+V`), lightbox preview foto struk, multi-draf kartu, dan tombol *quick link* |
| `components/assistant/NataVideoCallOverlay.tsx` | Overlay **Mode Video Call**: avatar Nata besar + animasi mengikuti state (mendengarkan/berpikir/bicara), subtitle ucapan, kontrol mikrofon/suara/akhiri, tombol **Scan Struk** (kamera live / file), dan kartu draf persetujuan tetap tampil |
| `components/assistant/NataReceiptCamera.tsx` | Viewport **kamera live** untuk scan struk (dipakai di chat dan panggilan): guide frame besar, capture ter-crop ke bingkai, shutter, galeri, torch, tukar kamera, dan tap-to-focus (Android yang mendukung) |
| `components/assistant/TransactionApprovalCard.tsx` | Kartu konfirmasi pemasukan/pengeluaran (format ribuan `Rp`, validasi rekening wajib, akhiran `[via Nata]` di judul, memicu `useDataSyncStore` & reaksi Nata Buddy) |
| `components/assistant/TransferApprovalCard.tsx` | Kartu konfirmasi transfer antar rekening (validasi rekening asal ≠ tujuan, tanggal hari ini memakai jam server aktual) |
| `lib/receiptOcr.ts` | OCR lokal di browser memakai `tesseract.js` (`ind` + `eng`) dengan singleton worker, resize/upscale + grayscale + contrast stretch (percentile 1–99%), retry sekali dengan threshold Otsu bila hasil kosong/tanpa angka, progress monotonik, dan timeout ramah |
| `lib/speechToText.ts` | Pembungkus **Web Speech API** (`SpeechRecognition` / `webkitSpeechRecognition`) untuk tombol mikrofon Nata: bahasa `id-ID`, hasil sementara (interim) dan final, pemetaan error ramah, serta penghentian sesi |
| `lib/textToSpeech.ts` | TTS **Web Speech Synthesis bawaan browser**: pembersih teks balasan (markdown/emoji/URL/`&`, nominal `Rp` jadi kata Indonesia), pemecah kalimat, pemilih voice `id-ID`, dan helper `speechSynthesis` |
| `lib/types/assistant.ts` | Tipe pesan, action transaksi/transfer, `QuickLink`, `BuddyAIEmotion`, dan `BuddyAIState` |
| `store/useAssistantStore.ts` | State chat bersama yang di-persist ke `localStorage` (`natakas-nata-assistant`, maks 40 pesan, dibersihkan & `URL.revokeObjectURL` saat reset/logout) |
| `store/useDataSyncStore.ts` | Counter sinkronisasi ringan (`dataVersion`) agar **Dashboard**, **Transaksi**, **Rekening**, dan **Laporan** otomatis refetch saat draf disetujui |

## Fitur Utama UX
- **Emosi Dinamis (`NataBuddyAvatar`):** `thinking`, `searching` (membaca struk), `typing`, serta emosi konteks balasan (`happy`, `balanced`, `empathetic`, `cautious`, `confused`).
- **Fake Streaming:** teks balasan muncul bertahap (*typewriter*) setelah respons backend diterima; klik gelembung untuk langsung menampilkan teks penuh.
- **Scan Struk Lokal (0 beban server):**
  - Berjalan 100% di browser user dengan `tesseract.js` (`["ind", "eng"]`).
  - Mendukung **Ambil Foto (Kamera)** lewat viewport kamera live yang sama dengan panggilan (bingkai panduan besar; hanya area di dalam bingkai yang di-crop dan dipindai), **Pilih File / Galeri**, dan **paste screenshot (`Ctrl+V` / `Cmd+V`)**.
  - **Tap-to-focus:** jika perangkat/browser mendukung `pointsOfInterest` + `focusMode` (umumnya Chrome Android), mengetuk preview kamera memfokuskan ke titik tersebut (`single-shot`, lalu kembali `continuous`) dengan indikator lingkaran hijau. iOS Safari/WebKit belum mendukung constraint ini, jadi tetap memakai autofocus bawaan tanpa error.
  - Teks mentah `[HASIL OCR STRUK]` disembunyikan dari tampilan chat; user melihat thumbnail foto lokal (klik untuk zoom di *lightbox*).
  - Foto lokal **tidak diupload ke server** dan **tidak disimpan di `localStorage`**.
  - Worker di-reuse (singleton) agar scan ke-2 dst. jauh lebih cepat, dengan progress monotonik (`0–100%`) dan timeout ramah (`25s` init / `20s` recognize).
- **Bicara ke Nata / Web Speech API Browser (0 beban server):**
  - Tombol mikrofon muncul otomatis hanya jika browser menyediakan `SpeechRecognition` atau `webkitSpeechRecognition` (Chrome, Edge, Safari; Firefox belum mendukung sehingga tombol disembunyikan dan user tetap mengetik manual).
  - Tidak ada model yang diunduh. Audio **tidak melewati server Natakas**, tetapi pada Chrome/Edge audio dikirim browser ke layanan pengenalan suara Google, dan Safari memakai layanan Apple. Karena itu tombol mikrofon dinonaktifkan saat offline dan UI memberi tahu bahwa suara diproses oleh layanan browser.
  - Durasi maksimal **15 detik**, bisa dihentikan manual atau otomatis; tersedia tombol **Batal**. Teks sementara ditampilkan saat user berbicara.
  - Hasil transkripsi final **diisi ke kolom input** (bisa diedit) dan tidak langsung dikirim, supaya nominal uang bisa dikoreksi dulu.
  - `Permissions-Policy` di `next.config.ts` mengizinkan `microphone=(self)` agar browser boleh meminta izin mikrofon.
  - Bahasa diatur lewat `NEXT_PUBLIC_STT_LANGUAGE` (default `id-ID`).
  - Error umum ditangani dengan pesan ramah: izin ditolak (`not-allowed`/`service-not-allowed`), mikrofon tidak ada (`audio-capture`), tidak ada suara (`no-speech`), gangguan layanan (`network`), dan bahasa tidak didukung (`language-not-supported`).
- **Dikte Suara & TTS Bawaan Browser:**
  - Tombol **mikrofon** di composer melakukan dikte: bicara → transkrip final masuk ke kolom input untuk diedit, tidak auto-send. Batas rekaman 15 detik.
  - Setiap balasan Nata punya tombol **Dengarkan** untuk membacakan balasan dengan **SpeechSynthesis API bawaan browser** (voice `id-ID` yang tersedia di perangkat, rate default `1`, bisa diubah via `NEXT_PUBLIC_TTS_RATE`/`NEXT_PUBLIC_TTS_VOICE`). Saat Nata bicara muncul indikator dan tombol **Hentikan**.
  - Sebelum dibacakan, teks dibersihkan (markdown/emoji/URL/`&` dibuang) dan nominal seperti `Rp3.002.500` diubah menjadi “tiga juta dua ribu lima ratus rupiah”. Teks dipecah per kalimat agar utterance panjang tidak terpotong (bug Chrome).
  - Tidak ada endpoint TTS server / Edge TTS / dependency `msedge-tts`; tidak ada audio yang dikirim ke backend. Latensi mulai suara hanya bergantung pada voice browser di perangkat.
  - Jika perangkat tidak punya voice bawaan (mis. Chrome desktop Linux tanpa voice speech-dispatcher), Nata menampilkan pesan bahwa suara bawaan browser belum tersedia; pengguna tetap bisa membaca subtitle/mengetik.
  - **Tombol Mode Suara dihapus** (redundan dengan Video Call); alur suara penuh (STT → AI → TTS) dilakukan lewat **Video Call**.
  - Draf transaksi/transfer dari suara tetap berupa kartu draf yang harus dikonfirmasi manual — tidak ada auto-approve finansial.
- **Mode Video Call / Panggilan Suara Nata (tanpa kamera, push-to-talk):**
  - Orb **Video Call** di composer (ikon kamera video; tampil saat kolom input kosong dan browser mendukung STT) membuka overlay layar penuh (portal ke `document.body`) dengan avatar Nata besar, latar gelap, dan **text box/riwayat chat disembunyikan**. Tidak ada tombol/bar Video Call terpisah di atas composer.
  - Ada efek suara chime pendek saat panggilan dimulai (dua nada naik) dan saat tombol Akhiri ditekan (dua nada turun), memakai Web Audio tanpa aset file (AudioContext bersama; otomatis `resume()` bila suspended di mobile).
  - Saat masuk panggilan, browser diminta izin mikrofon lewat `getUserMedia` (tanpa merekam); bola PTT baru aktif setelah izin diberikan.
  - **Push-to-talk:** user menekan & menahan **bola emerald gradient** untuk bicara (`SpeechRecognition` mode `continuous`), lalu melepaskan untuk mengirim. **Durasi maksimal rekaman di Video Call 60 detik** (dikte di chat biasa tetap 15 detik); timer `0:00 / 1:00` tampil di status saat mendengarkan. Ada feedback **getar (haptic)** dan **nada pendek** saat bola ditekan/dilepas. Tidak ada auto-listen otomatis setelah Nata menjawab; Nata hanya mendengarkan saat bola ditahan (tekan lama). Bola mendukung pointer mouse/touch dan keyboard (Space/Enter).
  - Alur: tahan bola → bicara → lepaskan → transkrip dikirim ke AI → Nata berpikir (animasi `thinking`) → balasan dibacakan TTS bawaan browser (animasi `talking` + reaksi emosi).
  - **Optimasi latensi:** di mode panggilan, typewriter chat dilewati (`skipTypewriter`) dan TTS mulai langsung memakai `fullContent` begitu respons AI datang.
  - **Prompt khusus mode suara:** transkrip Video Call dikirim dengan `voice_mode: true` sehingga backend menambahkan addendum prompt “MODE PANGGILAN SUARA” (balasan lisan singkat, tanpa bullet/markdown/URL, konfirmasi draf singkat, tanya ulang jika transkrip janggal). Chat manual biasa tetap memakai prompt standar (`voice_mode: false`).
  - **Optimasi render:** logika suara dipecah ke hook `useSpeechRecognition`, `useSpeechSynthesis`, `useVideoCallFlow`; kartu persetujuan dan item pesan dibungkus `React.memo` (`NataChatMessageItem`).
  - **Subtitle sinkron dengan suara:** teks balasan yang dibersihkan dipecah per kata dan muncul bertahap mengikuti event `onboundary` utterance dengan lead ±8% (sedikit lebih cepat dari ucapan; fallback estimasi waktu bila browser tidak mengirim boundary); setelah suara selesai seluruh teks tampil.
  - Avatar menyesuaikan gerakan: mendengarkan (`sparkle-eyes`, ring berdenyut), berpikir/mengetik (`nata-ai-thinking`/`nata-ai-typing`), bicara (`nata-talking`), dan emosi balasan terakhir.
  - Kontrol panggilan: tombol **suara** on/off dan tombol merah **Akhiri**; menahan bola saat Nata bicara akan menghentikan suara dan mulai mendengarkan.
  - **Scan struk di panggilan:** tombol **Scan Struk** di header overlay membuka menu **Ambil Foto (Kamera)** (viewport kamera live lewat `getUserMedia` + guide frame, shutter, torch/tukar kamera jika didukung, fallback galeri) atau **Pilih File / Galeri**. Hasil capture/berkas diproses OCR lokal yang sama, lalu otomatis dikirim ke Nata dengan `voice_mode: true`; progress OCR tampil di overlay dan bisa dibatalkan. Track kamera selalu dihentikan saat shutter, tutup kamera, atau akhiri panggilan. Izin kamera hanya diminta saat scanner dibuka.
  - **Keamanan draf:** jika balasan berisi draf transaksi/transfer (termasuk dari hasil scan struk), kartu persetujuan tampil di dalam panggilan dan tetap harus disetujui manual. Tidak ada auto-approve lewat suara.
  - Tidak merekam video; hanya satu frame JPEG yang diproses OCR lokal saat shutter. Riwayat chat tetap utuh setelah panggilan diakhiri.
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
