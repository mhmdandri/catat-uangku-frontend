# Panduan Environment & Deploy — Natakas Frontend

Dokumen ini menjadi checklist lengkap saat menjalankan **Natakas Frontend (Next.js)** di **Developer Mode** maupun saat **deploy dari awal (Production Mode)**.

---

## 1. Cara Kerja File Environment di Next.js & Docker

Next.js otomatis memilih file `.env` sesuai mode perintah yang dijalankan:

- **Developer Mode (`npm run dev`):**
  1. `.env.development.local` *(disarankan untuk dev lokal)*
  2. `.env.local`
  3. `.env.development`
  4. `.env`
- **Production Mode (`npm run build && npm run start`):**
  1. `.env.production.local`
  2. `.env.local`
  3. `.env.production`
  4. `.env`
- **Docker Compose (`docker compose up -d --build`):**
  - Docker Compose otomatis membaca file `.env` di folder `frontend/` untuk mengisi `build.args` dan `environment`.

> **PENTING:** Semua variabel berawalan `NEXT_PUBLIC_*` di-embed ke bundle client saat **`npm run build` / `docker build`**. Jika Anda mengubah nilai `.env` di production, **wajib jalankan build ulang** (`docker compose up -d --build`), bukan sekadar `docker compose restart`.

---

## 2. Daftar Lengkap Environment Variables

Frontend tidak menyimpan secret database maupun `JWT_SECRET` (semua secret sensitif ada di backend). Namun semua variabel berikut **wajib sinkron** dengan konfigurasi backend:

| Variable | Contoh Developer | Contoh Production (Docker) | Wajib? | Keterangan |
| :--- | :--- | :--- | :---: | :--- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080/api/v1` | `http://catat-backend:8080/api/v1` *(atau `https://api.domainanda.com/api/v1`)* | **Wajib** | URL Backend Go dengan prefix `/api/v1`, tanpa trailing `/` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | `http://catat-frontend:3000` *(atau `https://app.domainanda.com`)* | **Wajib** | URL aplikasi Next.js untuk SSR `serverGet` |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | `https://app.domainanda.com` | **Wajib** | URL publik website untuk metadata SEO, canonical, `sitemap.xml`, `robots.txt`, & OpenGraph |
| `NEXT_PUBLIC_USE_SECURE_COOKIE` | `false` | `true` | **Wajib** | Set `true` jika diakses via HTTPS (production), `false` untuk HTTP lokal |
| `NEXT_PUBLIC_COOKIE_DOMAIN` | *(kosong)* | *(kosong)* atau `.domainanda.com` | Opsional | Samakan dengan `COOKIE_DOMAIN` di backend |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | *(kosong)* | `0x4AAAAAAA...` | Opsional* | Public Site Key dari Cloudflare Turnstile |

- \* **Harus sepasang** dengan `TURNSTILE_SECRET_KEY` di backend:
  - Jika backend mengisi `TURNSTILE_SECRET_KEY`, frontend **wajib** mengisi `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, jika tidak user tidak bisa login/register.
  - Di developer mode, kosongkan keduanya agar login/register tidak meminta captcha.

---

## 3. Menjalankan Developer Mode (Lokal)

1. Salin template developer:
   ```bash
   cp .env.development.example .env.development.local
   ```
2. Install dependency & jalankan dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Buka `http://localhost:3000` (pastikan backend Go sudah berjalan di `http://localhost:8080`).

---

## 4. Deploy dari Awal — Production Mode (VPS + Docker Compose)

### Langkah 1: Pastikan Backend & Network Sudah Siap
Pastikan network `moha_network` sudah dibuat dan container `catat-backend` sudah berjalan (lihat `backend/DEPLOY.md`):
```bash
docker network create moha_network || true
```

### Langkah 2: Buat File `.env` Production
```bash
cp .env.production.example .env
chmod 600 .env
```
Buka `.env` dan pastikan nilai berikut sesuai server Anda:
- `NEXT_PUBLIC_API_URL` (contoh internal Docker: `http://catat-backend:8080/api/v1`)
- `NEXT_PUBLIC_APP_URL` (contoh internal Docker: `http://catat-frontend:3000`)
- `NEXT_PUBLIC_SITE_URL` (wajib URL publik HTTPS, contoh: `https://app.domainanda.com`)
- `NEXT_PUBLIC_USE_SECURE_COOKIE=true`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (isi Site Key Cloudflare Turnstile jika aktif di backend)

### Langkah 3: Build & Jalankan Container
```bash
docker compose up -d --build
```

### Langkah 4: Reverse Proxy (Nginx / Caddy / Cloudflare Tunnel)
Arahkan domain publik Anda (misal `https://app.domainanda.com`) ke container `catat-frontend:3000`, dan pastikan header proxy meneruskan HTTPS (`X-Forwarded-Proto: https`) agar cookie `Secure` bekerja normal.

### Langkah 5: Verifikasi Pasca-Deploy
```bash
docker compose ps
docker compose logs -f frontend
```
Checklist cepat di browser:
1. Buka `https://app.domainanda.com` — logo Natakas dan favicon tampil.
2. Coba login/register — widget Turnstile muncul (jika diaktifkan) dan cookie session tersimpan (`Secure`, `HttpOnly`).
3. Cek `https://app.domainanda.com/robots.txt` dan `/sitemap.xml` — pastikan URL-nya mengarah ke domain production (bukan `localhost:3000`).
