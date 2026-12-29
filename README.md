# Chapter 23: The Hani Edit (Next.js + Supabase + Docker)

Website ulang tahun interaktif bergaya Prezi untuk **Hani** (lahir 27 Januari 2004, memasuki **Chapter 23** pada **27 Januari 2027**) dengan latar ruangan fotorealistik 2K terpisah untuk desktop (`16:9`) dan mobile portrait (`9:16`) dalam palet **Cherry Pink (`#F28599`)** dan **Deep Burgundy (`#69122A`)**.

## Menjalankan dengan Docker (Paling Cepat)

### 1. Mode Demo Lokal (tanpa Supabase)
```bash
docker compose up --build -d
```
Buka `http://localhost:3000` (sandi Owner Studio demo: `cherry23`).

### 2. Mode Produksi dengan Supabase
Karena Next.js menanamkan variabel `NEXT_PUBLIC_*` saat proses build, kirimkan variabel Supabase lewat `.env` di folder root atau lewat `--build-arg`:

```bash
# Opsi A: Menggunakan Docker Compose + file .env
cp .env.example .env
# Edit .env dan isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_OWNER_EMAIL
docker compose up --build -d

# Opsi B: Menggunakan docker build & docker run langsung
docker build \
  --build-arg NEXT_PUBLIC_SUPABASE_URL="https://YOUR-PROJECT.supabase.co" \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR-ANON-KEY" \
  --build-arg NEXT_PUBLIC_OWNER_EMAIL="hani@example.com" \
  -t chapter-23-hani-edit:latest .

docker run -d --name chapter-23-hani-edit -p 3000:3000 --restart unless-stopped chapter-23-hani-edit:latest
```

### 3. Auto-Build & Push ke GitHub Container Registry (GHCR)
Workflow tersedia di `.github/workflows/docker-ghcr.yml`:
1. Push repositori ini ke GitHub (branch `main`).
2. (Opsional untuk Supabase) Buka **Settings -> Secrets and variables -> Actions -> Variables** (atau **Secrets**), lalu tambahkan `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `NEXT_PUBLIC_OWNER_EMAIL`.
3. Setiap push ke `main`, tag semver (`v1.0.0`), atau klik **Run workflow** di tab Actions otomatis membangun image multi-arch (`linux/amd64` dan `linux/arm64`) lalu push ke `ghcr.io/<username>/<repo>:latest`. Pada Pull Request, workflow hanya menguji build tanpa push.
4. Untuk menjalankan image dari GHCR di VPS:
```bash
GHCR_OWNER=<username-github> GHCR_REPO=<nama-repo> docker compose -f docker-compose.prod.yml pull
GHCR_OWNER=<username-github> GHCR_REPO=<nama-repo> docker compose -f docker-compose.prod.yml up -d
```

### 4. Ekspor Image ke File `.tar` (untuk VPS tanpa Registry)
```bash
docker save -o chapter-23-hani-edit.tar chapter-23-hani-edit:latest
# Di server tujuan:
docker load -i chapter-23-hani-edit.tar
docker run -d --name chapter-23-hani-edit -p 3000:3000 --restart unless-stopped chapter-23-hani-edit:latest
```

Endpoint healthcheck tersedia di `GET /api/health`.

## Menjalankan Secara Lokal (Tanpa Docker)
```bash
npm install
npm run dev
```
Buka `http://localhost:3000`. Tanpa konfigurasi `.env.local`, aplikasi otomatis berjalan di **Mode Demo Lokal**.

Atau buka langsung `prototype/standalone-preview.html` di browser tanpa server.

## Menghubungkan ke Supabase (Produksi)
1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu jalankan isi file `supabase/migrations/001_initial_schema.sql`.
3. Buat 1 akun pemilik (email & password Hani) di **Authentication -> Users**.
4. Salin `.env.example` menjadi `.env` (untuk Docker) atau `.env.local` (untuk dev lokal), lalu isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `NEXT_PUBLIC_OWNER_EMAIL`.

## Struktur Folder
- `.github/workflows/docker-ghcr.yml`: GitHub Actions CI/CD auto-build multi-arch & push ke GHCR
- `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `docker-compose.prod.yml`: Konfigurasi container Node 22 Alpine (Next.js standalone)
- `src/app/`: Next.js App Router (`layout.tsx` dengan `next/font/google`, `globals.css`, `page.tsx`, `api/health/route.ts`)
- `src/components/`: Komponen modular (`BirthdayRoomApp`, `RoomStage`, `OwnerStudioDrawer`, `WishModals`, `Icons`)
- `src/lib/`: Konfigurasi kamera `16:9`/`9:16`, klien Supabase, Web Audio controller, dan data awal
- `supabase/migrations/`: Skema Postgres, RLS, bucket Storage `board-media`, RPC `toggle_gift_claim`, dan Realtime
- `public/assets/`: Aset ruangan 2K WebP desktop & mobile + foto editorial
- `prototype/standalone-preview.html`: Versi preview HTML tunggal (sudah lolos audit antislop)
- `anti-slop/`: Laporan audit `audit-001` & Delivery Gate PASS
