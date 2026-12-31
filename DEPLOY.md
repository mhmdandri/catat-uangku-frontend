# Panduan Environment, Deploy & Parallel Deployment — NataKas Frontend

Dokumen ini menjadi checklist operasional **NataKas Frontend (Next.js App Router)** untuk **Development Mode**, **Production Mode**, **Parallel Deployment (`uangku.mohaproject.tech` + `natakas.my.id`)**, dan **Rollback**.

---

## 1. Cara Kerja File Environment di Next.js & Docker

Next.js otomatis memilih file `.env` sesuai mode perintah yang dijalankan:

- **Developer Mode (`npm run dev`):**
  1. `.env.development.local`
  2. `.env.local`
  3. `.env.development`
  4. `.env`
- **Production Mode (`npm run build && npm run start`):**
  1. `.env.production.local`
  2. `.env.local`
  3. `.env.production`
  4. `.env`
- **Docker Compose (`docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build`):**
  - Docker Compose membaca `.env` di folder `frontend/` untuk mengisi `build.args` dan `environment`.

> **PENTING (`NEXT_PUBLIC_*`):** Semua variabel berawalan `NEXT_PUBLIC_*` di-embed ke bundle client saat **`npm run build` / `docker build`**. Setiap perubahan domain (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`) **wajib diikuti build ulang (`--build`)**, bukan sekadar restart container.

---

## 2. Daftar Environment Variables

| Variable | Contoh Development | Contoh Production (Domain Baru) | Wajib? | Keterangan |
| :--- | :--- | :--- | :---: | :--- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8080/api/v1` | `http://natakas-backend:8080/api/v1` *(lama: `http://catat-backend:8080/api/v1`)* | **Wajib** | URL Backend Go dengan prefix `/api/v1`, tanpa trailing `/` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | `http://natakas-frontend:3000` *(lama: `http://catat-frontend:3000`)* | **Wajib** | URL internal Next.js untuk SSR `serverGet` |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | `https://natakas.my.id` *(lama: `https://uangku.mohaproject.tech`)* | **Wajib** | URL publik HTTPS untuk metadata SEO, canonical, `sitemap.xml`, `robots.txt`, & OpenGraph |
| `NEXT_PUBLIC_USE_SECURE_COOKIE` | `false` | `true` | **Wajib** | Wajib `true` di HTTPS production |
| `NEXT_PUBLIC_COOKIE_DOMAIN` | *(kosong)* | *(kosong)* | Opsional | **Kosongkan** untuk host-only cookies (wajib saat parallel deployment!) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | *(kosong)* | `0x4AAAAAAA...` | Opsional* | Harus sepasang dengan `TURNSTILE_SECRET_KEY` di backend |
| `FRONTEND_CONTAINER_NAME` | `natakas-frontend-dev` | `natakas-frontend` *(lama: `catat-frontend`)* | Opsional | Wajib unik di `moha_network` saat parallel deployment |
| `APP_NETWORK_NAME` | *(lokal dev)* | `moha_network` | Opsional | External network bersama di production |

---

## 3. Menjalankan Development Mode (Lokal)

### Opsi A — Node Lokal
```bash
cp .env.example .env.local
npm install
npm run dev
```

### Opsi B — Docker Compose Development
```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

---

## 4. Deploy Production Mode (Docker Compose)

### Langkah 1: Pastikan Network & Backend Pasangannya Siap
Pastikan external network `moha_network` aktif dan container backend pasangan (`catat-backend` untuk domain lama, atau `natakas-backend` untuk `natakas.my.id`) sudah `healthy`.

### Langkah 2: Siapkan `.env` Production
```bash
cp .env.example .env
chmod 600 .env
```
Pastikan nilai berikut sinkron dengan instance backend:
- `FRONTEND_CONTAINER_NAME=natakas-frontend` *(atau `catat-frontend` untuk instance lama)*
- `NEXT_PUBLIC_API_URL=http://natakas-backend:8080/api/v1`
- `NEXT_PUBLIC_APP_URL=http://natakas-frontend:3000`
- `NEXT_PUBLIC_SITE_URL=https://natakas.my.id`
- `NEXT_PUBLIC_USE_SECURE_COOKIE=true`
- `NEXT_PUBLIC_COOKIE_DOMAIN=` *(kosong — host-only cookie)*
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY=<site-key-turnstile>`

### Langkah 3: Validasi & Build Container
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml config --quiet
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

### Langkah 4: Reverse Proxy (Nginx Proxy Manager)
Arahkan `https://natakas.my.id` ke `natakas-frontend:3000`, dan arahkan path `/api/v1/auth/google/callback` (serta endpoint mobile `/api/v1/*` jika diperlukan) ke `natakas-backend:8080`. Pastikan header `X-Forwarded-Proto: https` dan `X-Forwarded-Host` diteruskan.

### Langkah 5: Verifikasi Pasca-Deploy
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
docker compose -f docker-compose.yml -f docker-compose.prod.yml logs --tail=50 frontend
```
Checklist di browser:
1. Buka `https://natakas.my.id/robots.txt` dan `https://natakas.my.id/sitemap.xml` — pastikan URL mengarah ke `https://natakas.my.id`.
2. Uji login, refresh halaman, dan logout — pastikan cookie `access_token` & `refresh_token` bersifat **host-only** (`Domain` tidak melebar ke domain lain), `HttpOnly`, `Secure`, `SameSite=Lax`.
3. Uji login Google OAuth & tampilan avatar/lampiran lama dari `backend_uploads_data`.
4. Pastikan sesi di `https://uangku.mohaproject.tech` tetap berjalan independen tanpa terganggu.

---

## 5. Rollback Cepat

```bash
# Opsi A — Hentikan hanya instance frontend baru (domain lama tetap berjalan)
docker compose -f docker-compose.yml -f docker-compose.prod.yml down

# Opsi B — Kembalikan ke commit sebelumnya dan rebuild
git checkout <commit-sebelumnya>
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```
