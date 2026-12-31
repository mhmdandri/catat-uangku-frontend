# NataKas Frontend

Aplikasi web pencatat keuangan pribadi dan grup berbasis Next.js App Router (BFF proxy).

## Menjalankan Development Lokal

### Opsi A — Node Lokal (`npm run dev`)
1. Salin file environment:
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies dan jalankan development server:
   ```bash
   npm install
   npm run dev
   ```
3. Buka `http://localhost:3000` di browser (pastikan backend berjalan di `http://localhost:8080`).

### Opsi B — Docker Compose Development
```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
```

## Menjalankan Production (Docker Compose)

```bash
cp .env.example .env
chmod 600 .env
# Wajib isi NEXT_PUBLIC_API_URL, NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_SITE_URL, dan FRONTEND_CONTAINER_NAME
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

## Verifikasi Kode

```bash
npx eslint --max-warnings=0 .
npx tsc --noEmit
npm run build
```

Lihat panduan lengkap environment variables, parallel deployment, dan checklist pasca-deploy di [DEPLOY.md](./DEPLOY.md).
