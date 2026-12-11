# SKD X-Ray Pattern Trainer (CPNS 2026)

Aplikasi latihan & simulasi CAT SKD CPNS 2026 berbasis **SvelteKit PWA + Cloudflare Free Tier** (Workers, D1, KV, Static Assets) dengan fitur unggulan **Mode X-Ray Pola**, **Dual-Track Solver TIU**, **Kalibrasi TKP 1–5**, **Kuota Gratis 10 Soal + Login**, dan **Analitik Kelemahan Psikometri**.

> **Wajib untuk AI Agent / Kontributor Baru (Onboarding Order):**  
> Baca berurutan: `README.md` → [docs/BLUEPRINT.md](docs/BLUEPRINT.md) → [LOG.md](LOG.md) sebelum melakukan perubahan kode, lalu catat setiap update di [LOG.md](LOG.md).

---

## Struktur Folder

```text
CPNS/
├── app/                         # Aplikasi web SvelteKit PWA + Cloudflare Workers
│   ├── src/
│   │   ├── lib/components/      # XRayHighlighter, XRayPanel, GuestGateModal
│   │   ├── lib/server/          # Auth PBKDF2, D1 queries, Option Shuffling
│   │   ├── lib/types/           # Kontrak tipe SKD & 10 enum taksonomi pengecoh
│   │   └── routes/              # Beranda, Latihan, Simulasi CAT, Review, Analitik, Auth, API
│   ├── static/images/           # Aset SVG Matriks 3x3 (Cloudflare Static Assets)
│   └── wrangler.jsonc           # Konfigurasi Workers, D1, KV, & Observability
├── db/
│   ├── migrations/              # Skema SQL Cloudflare D1 (0001_init.sql)
│   └── seeds/                   # File SQL hasil kurator (seed_sample.sql)
├── docker/
│   ├── web.Dockerfile           # Node Active LTS (bookworm-slim + OS security patch)
│   ├── web-entrypoint.sh        # Auto-migrate & auto-seed D1 lokal saat start
│   └── kurator.Dockerfile       # Node Active LTS khusus kurator AI offline
├── docs/
│   ├── BLUEPRINT.md             # Single Source of Truth & Master Rules proyek
│   ├── DEPLOY.md                # Panduan Docker lokal, Pre-Deploy Gate, & deploy manual Cloudflare
│   └── _reference-blueprint/    # Referensi standar engineering (QA, Security, DevOps, Memory)
├── tools/
│   └── kurator/                 # Pipeline kurator offline (CSV -> xray_json -> SQL)
├── LOG.md                       # Append-only Project Continuity Log untuk transisi model/agent
├── docker-compose.yml           # Orkestrasi lokal (web + kurator)
├── Makefile                     # Shortcut perintah harian (make up, make curate, dll)
└── .env.example                 # Template GEMINI_API_KEY untuk kurator offline
```

---

## Quickstart Lokal dengan Docker (Direkomendasikan)

Semua berjalan di container **`node:lts-bookworm-slim`** (Active LTS terbaru + security patch OS) dengan D1 lokal yang otomatis dimigrasi dan di-seed:

```bash
make up
# atau: docker compose up --build
```

Buka **`http://localhost:5173`** di browser.

### Perintah Harian (`Makefile`)
- `make up` — build & jalankan aplikasi lokal
- `make down` — hentikan container
- `make check` — jalankan `svelte-check` & `vite build` di dalam Docker
- `make validate` — validasi `tools/kurator/data/soal_terkurasi.json`
- `make curate` — kurasi CSV baru dengan Gemini Pro (salin `.env.example` → `.env` dan isi `GEMINI_API_KEY`)
- `make export-sql` — ekspor JSON terkurasi menjadi `db/seeds/seed_sample.sql`
- `make seed` — muat seed SQL terbaru ke D1 lokal
- `make reset-db` — reset database D1 lokal ke kondisi bersih

---

## Deploy Manual ke Cloudflare Free Tier

Lihat panduan lengkap & Pre-Deploy Security/QA Gate di [docs/DEPLOY.md](docs/DEPLOY.md).
