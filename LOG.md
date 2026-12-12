# Project Continuity Log (`LOG.md`)

> **Fungsi:** Memori proyek terpusat (*append-only*) sesuai prinsip `docs/_reference-blueprint/14-project-memory.md`.  
> **Aturan Handoff:** Setiap model atau AI Agent yang melanjutkan proyek ini **wajib** membaca `README.md` → `docs/BLUEPRINT.md` → `LOG.md` sebelum menulis kode, lalu menambahkan entri baru di bagian bawah file ini setiap kali menyelesaikan update.

---

## Ringkasan Status Terkini (Snapshot)

- **Proyek:** SKD X-Ray Pattern Trainer (CPNS 2026)
- **Target Hosting:** Cloudflare Free Tier (Workers + Static Assets + D1 + KV) — **Deploy manual oleh user**
- **Runtime Docker:** `node:lts-bookworm-slim` (Active LTS terbaru + OS security patch)
- **Status Build Terakhir:** `PASSED` (`svelte-check` 0 errors, `vite build` + `@sveltejs/adapter-cloudflare` sukses)
- **Bank Soal Sampel:** 18 soal terverifikasi (6 TWK, 6 TIU termasuk 2 Matriks 3×3 SVG, 6 TKP) — 18/18 lolos `validate_xray.js`
- **Next Action untuk User / Agent Berikutnya:**
  1. User menjalankan `make up` untuk menguji aplikasi di `http://localhost:5173`.
  2. Besok: User menambahkan soal baru ke `tools/kurator/data/bank_soal_mentah.csv`, lalu jalankan `make curate && make validate && make export-sql && make seed`.
  3. Saat siap produksi: User menjalankan deploy manual mengikuti `docs/DEPLOY.md`.

---

## Riwayat Eksekusi (Append-Only)

### [2026-12-07 23:40–00:02 WIB] — Initial MVP Build (Fase 1–6)
- **Stage:** Planning → Architecture → Backend & Frontend Implementation → Local Verification
- **Keputusan Pengguna yang Dikunci:**
  1. Aset gambar figural/Matriks 3×3 memakai **Cloudflare Static Assets (SVG)** agar 100% gratis tanpa kartu kredit.
  2. Sistem akses memakai **kuota gratis 10 pertanyaan untuk tamu**, lalu **wajib login/daftar gratis** untuk membuka 1 modul penuh (progres 10 soal tamu otomatis dimigrasikan ke akun baru).
  3. Dibuatkan 18 soal sampel awal + pipeline kurator offline siap pakai untuk CSV baru.
  4. Deployment Cloudflare dilakukan **manual oleh pengguna**.
- **Artefak yang Dibuat:**
  - `db/migrations/0001_init.sql` (`users`, `sessions`, `soal_skd`, `sesi_ujian`, `riwayat_jawaban` + indeks)
  - `tools/kurator/` (`kurator_xray.js`, `validate_xray.js`, `export_sql.js`, `data/bank_soal_mentah.csv`, `data/soal_terkurasi.json`)
  - `db/seeds/seed_sample.sql` (18 soal terverifikasi)
  - `app/static/images/figural/matriks_01.svg` & `matriks_02.svg`
  - `app/src/lib/server/` (`auth.ts` PBKDF2 Web Crypto, `shuffle.ts` Option & Item Shuffling, `db.ts` D1 + KV cache & analitik psikometri)
  - `app/src/routes/` (Beranda, Auth, Latihan X-Ray, Simulasi CAT, Review Sesi, Analitik Psikometri, dan 6 REST API endpoints)
- **Verifikasi:**
  - `validate_xray.js`: **18/18 valid, 0 gagal**
  - `svelte-check`: **0 errors, 0 warnings**
  - `vite build` (`@sveltejs/adapter-cloudflare`): **Sukses**

### [2026-12-08 00:03–00:05 WIB] — Dockerization & Repository Cleanup
- **Stage:** DevOps / Local Containerization
- **Perubahan:**
  - Membuat `docker/web.Dockerfile`, `docker/web-entrypoint.sh` (auto-migrate & auto-seed D1 lokal), dan `docker/kurator.Dockerfile`.
  - Membuat `docker-compose.yml` dengan isolasi volume `web_node_modules`, `kurator_node_modules`, dan `d1_local_state`.
  - Membuat `Makefile`, `.dockerignore`, `.env.example`, `.nvmrc`, dan `README.md`.
  - Memindahkan `DEPLOY.md` ke `docs/DEPLOY.md` agar root repository bersih.
- **Verifikasi:** `bash -n docker/web-entrypoint.sh` lolos tanpa error.

### [2026-12-08 00:09–00:13 WIB] — Node Active LTS Security Upgrade, Reference Blueprint Adoption, & `LOG.md`
- **Stage:** Security Hardening & Governance Alignment
- **Perubahan:**
  1. **Upgrade Node.js & OS Security Patch di Docker:**
     - Mengubah `docker/web.Dockerfile` dan `docker/kurator.Dockerfile` dari `node:22-bookworm-slim` ke **`node:lts-bookworm-slim`** (Active LTS terbaru dengan patch keamanan mutakhir) + menambahkan `apt-get update && apt-get upgrade -y --no-install-recommends` untuk patch CVE Debian OS.
     - Memperbarui `.nvmrc` menjadi `lts/*`.
  2. **Security Hardening (Adaptasi `docs/_reference-blueprint/10-security-agent.md` & `19-configuration-standard.md`):**
     - Memperbarui cookie `skd_session` & `skd_guest` (`auth.ts`, `hooks.server.ts`, `register`, `login`) agar `secure: url.protocol === 'https:'` (otomatis `Secure` di HTTPS produksi Cloudflare, tetap jalan di `http://localhost:5173`).
     - Menambahkan HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`) dan explicit error logging di `app/src/hooks.server.ts`.
  3. **Blueprint & Governance:**
     - Mengadopsi aturan yang cocok dari `docs/_reference-blueprint/` ke dalam `docs/BLUEPRINT.md` sebagai Single Source of Truth.
     - Memperbarui `docs/DEPLOY.md` dengan **Pre-Deploy Security & QA Gate** dan **Post-Deploy Verification**.
     - Membuat `LOG.md` ini sebagai *Project Continuity Log* untuk transisi model/agent.
- **Verifikasi:** `svelte-check` (**0 errors, 0 warnings**) & `vite build` (`@sveltejs/adapter-cloudflare` sukses dalam 9.31s).

### [2026-12-08 00:26 WIB] — Fix Docker Network Subnet Pool Exhaustion
- **Stage:** Bug Fix / DevOps
- **Masalah:** `docker compose up` gagal membuat `cpns_default` dengan error `all predefined address pools have been fully subnetted` karena kuota bridge network di Docker daemon host penuh.
- **Perubahan:** Menambahkan `network_mode: bridge` pada service `web` dan `kurator` di `docker-compose.yml` agar memakai default bridge network Docker tanpa membuat subnet baru (tetap mempertahankan port mapping `127.0.0.1:5175:5173` dan akses internet keluar).
- **Status:** Siap diuji ulang dengan `make up`.

### [2026-12-08 00:32 WIB] — Fix Reload Loop (Vite HMR/Watcher) & Latihan Reshuffle Bug
- **Stage:** Bug Fix / QA
- **Akar Masalah:**
  1. Browser mengakses port `5175` sementara HMR WebSocket Vite mengarah ke port `5173` → koneksi HMR putus-sambung dan memicu reload halaman berulang.
  2. Vite file watcher memantau `.wrangler/**` → setiap penulisan SQLite D1 (`riwayat_jawaban`/`sessions`) memicu full-page reload.
  3. `latihan/+page.svelte` memanggil `await invalidateAll()` setelah submit jawaban → menjalankan ulang `latihan/+page.server.ts` yang langsung mengacak ulang daftar soal sebelum pengguna sempat membaca pembahasan X-Ray.
- **Perubahan:**
  - `app/vite.config.ts`: menambahkan `server.watch.ignored` untuk `**/.wrangler/**`, `**/.svelte-kit/**`, `**/node_modules/**` dan konfigurasi `server.hmr.clientPort` dari `VITE_HMR_CLIENT_PORT`.
  - `docker-compose.yml`: menambahkan `VITE_HMR_CLIENT_PORT=5175`.
  - `app/src/lib/stores/quota.svelte.ts` + `app/src/routes/+layout.svelte`: update badge kuota gratis secara reaktif di client tanpa `invalidateAll()`.
  - `app/src/routes/latihan/+page.svelte`: menghapus `invalidateAll()`, membekukan daftar soal per filter, dan menampilkan pembahasan Mode X-Ray sampai pengguna mengklik tombol `Soal Berikutnya →`.
- **Verifikasi:** `svelte-check` (**0 errors, 0 warnings**). Siap diuji ulang dengan `docker compose down && make up`.

### [2026-12-08 18:30 WIB] — Integrasi `microsoft/markitdown[pdf]` untuk Ingest PDF Lokal di Docker Kurator
- **Stage:** Feature / Data Pipeline (`tools/kurator/`)
- **Perubahan:**
  - `docker/kurator.Dockerfile`: menambahkan Python3 + isolated venv `/opt/markitdown-venv` berisi `markitdown[pdf]` di atas `node:lts-bookworm-slim` + OS security patch (tanpa perlu instal Python di laptop host).
  - `tools/kurator/pdf_to_md.py`: konversi batch/single file `.pdf`/`.docx`/`.pptx`/`.txt` dari `tools/kurator/inbox/` ke `tools/kurator/out/*.md` (0 token lokal) dengan deteksi otomatis PDF hasil scan (`< 100 karakter`).
  - `tools/kurator/md_to_csv.js`: parser Markdown → `tools/kurator/out/draft_soal.csv` memakai Gemini Flash (`GEMINI_EXTRACT_MODEL`) dengan aturan ketat Ground Truth (tidak menebak kunci bila tidak tertulis di sumber) dan flag soal yang butuh aset gambar figural.
  - `Makefile`, `.gitignore`, `.env.example`, `docs/BLUEPRINT.md`, dan `docs/DEPLOY.md` diperbarui dengan perintah `make build-kurator`, `make pdf-to-md`, dan `make md-to-csv`.
- **Verifikasi:** Syntax check `python3 -m py_compile` & `node --check`.

### [2026-12-08 19:49 WIB] — Upgrade `md_to_csv.js` (2-Pass Kunci Akhir, Auto-Skip Gambar/Pecahan, Parafrase Isomorfik) & Model Gemini 3.5+
- **Stage:** Pipeline Tuning & Model Upgrade
- **Perubahan:**
  - `tools/kurator/md_to_csv.js`:
    - Menambahkan **Pass 1** (`extractAnswerKeyMap`) untuk memindai bagian kunci jawaban/pembahasan di halaman akhir PDF lalu otomatis menggabungkan (`join`) berdasarkan `nomor_soal` pada **Pass 2**.
    - Menambahkan penanganan rekonstruksi **layout 2 kolom** dan **Auto-Skip** otomatis untuk soal bergambar hilang (`skip_gambar`), rumus pecahan rusak (`skip_rumus_rusak`), atau tidak lengkap (`skip_tidak_lengkap`).
    - Menambahkan opsi pengembangan/parafrase soal isomorfik (`ENABLE_PARAPHRASE=true`) tanpa mengubah logika & kunci Ground Truth.
  - Upgrade default model ke seri aktif terbaru: `GEMINI_EXTRACT_MODEL=gemini-3.5-flash` dan `GEMINI_MODEL=gemini-3.8-flash` (di `md_to_csv.js`, `kurator_xray.js`, `.env.example`, `docker-compose.yml`).
- **Verifikasi:** `node --check` pada `md_to_csv.js` & `kurator_xray.js`.

### [2026-12-09 08:33 WIB] — Gemini Free Tier Resiliency (Pacing, Exponential Backoff 503/429, Fallback Model, & Checkpoint Resume)
- **Stage:** Pipeline Reliability / Rate-Limit Engineering
- **Masalah:** `make md-to-csv` berhenti pada error `503 UNAVAILABLE ("This model is currently experiencing high demand")` di Free Tier tanpa retry/fallback dan tanpa menyimpan progres batch.
- **Perubahan:**
  - Membuat `tools/kurator/gemini_client.js`: wrapper `generateWithResilience` dengan jeda pacing antar batch (`GEMINI_DELAY_MS=6500` ms ≈ 9 RPM aman Free Tier), retry exponential backoff + jitter hingga 5× untuk `503`/`429`, dan auto-fallback ke `GEMINI_FALLBACK_MODELS` (`gemini-3.5-flash-lite`, `gemini-3.6-flash`, `gemini-3.8-flash`).
  - Memperbarui `tools/kurator/md_to_csv.js`: memperkecil ukuran batch (`8.000` chars soal / `10.000` chars kunci) dan menyimpan checkpoint otomatis (`out/.checkpoint_<file>.json`) setelah tiap batch agar bisa resume otomatis jika terhenti.
  - Memperbarui `tools/kurator/kurator_xray.js`: menambahkan pacing, retry/fallback, dan auto-resume per `id_soal` (menyimpan progres setiap 1 soal selesai ke `data/soal_terkurasi.json`).
  - Memperbarui `.env.example` & `docker-compose.yml`.
- **Verifikasi:** `node --check` pada `gemini_client.js`, `md_to_csv.js`, dan `kurator_xray.js`.

### [2026-12-09 16:43 WIB] — Prompt Siap Pakai untuk Konversi Raw `.md` → CSV via AI Chat
- **Stage:** Workflow Optimization (`tools/kurator/`)
- **Perubahan:** Membuat `tools/kurator/PROMPT_CHAT_MD_TO_CSV.md` berisi prompt terstruktur untuk mengonversi file `.md` mentah (hasil `markitdown`) menjadi CSV berformat `bank_soal_mentah.csv` langsung melalui UI chat AI (mendukung layout 2 kolom, auto-skip gambar/pecahan rusak, pencocokan kunci di halaman akhir, batching 25 soal agar tidak terpotong limit output, dan parafrase isomorfik).

### [2026-12-11 11:10 WIB] — Deduplikasi `id_soal` & Audit Kesesuaian `skd_xray_cpns_full.csv` terhadap Kisi-Kisi CPNS 2026
- **Stage:** Data Quality Audit (`tools/kurator/data/skd_xray_cpns_full.csv`)
- **Perubahan:** Menomori ulang seluruh `5.379` baris `id_soal` menjadi unik (`TWK-0101`..`TWK-2077`, `TIU-0101`..`TIU-1973`, `TKP-0101`..`TKP-1629`, 0 duplikat ID).
- **Hasil Audit:** 55,4% (`2.979` soal) sudah selaras kisi-kisi 2026 & punya Ground Truth lengkap; 32,9% (`1.772` soal) topiknya selaras 2026 tetapi belum ada kunci/bobot TKP; 11,7% (`628` soal) merupakan topik lama (Sinonim, Antonim, Analogi Kata, Sejarah hafalan); 236 soal duplikat teks; 2 soal opsi kosong.

### [2026-12-11 11:15 WIB] — Pre-Clean Dataset & Tagging Arsip (`status_audit`)
- **Stage:** Data Preparation (`tools/kurator/clean_csv.py`)
- **Perubahan:**
  - Membuat `tools/kurator/clean_csv.py` + target Makefile `clean-csv` dan `curate-ready`.
  - Menambahkan kolom `status_audit` ke file arsip `tools/kurator/data/skd_xray_cpns_full.csv` (5.379 baris tetap utuh):
    - `siap_kurasi_2026`: **2.822** (52,5%)
    - `belum_lengkap_kunci`: **1.741** (32,4%)
    - `topik_lama_2026`: **578** (10,7%)
    - `duplikat`: **236** (4,4%)
    - `opsi_tidak_lengkap`: **2** (0,0%)
  - Mengekspor **2.822 soal unik & siap kurasi** ke `tools/kurator/data/bank_soal_siap_kurasi.csv`.
- **Verifikasi:** `clean_csv.py` berjalan sukses dengan 0 error.

### [2026-12-11 11:20 WIB] — Dukungan Opsi Gambar (A–E) & Generator Soal TIU Figural SVG 2026
- **Stage:** Feature / UI + Content Generator
- **Perubahan:**
  - `app/src/lib/types/skd.ts` & `app/src/lib/server/shuffle.ts`: menambahkan `imageUrl` pada `DisplayOption` dan `parseOptionContent()` (mendukung `/images/...svg` dan `![alt](/images/...)`, 100% *backward-compatible* dengan opsi teks biasa dan *Option Shuffling*).
  - `app/src/routes/latihan/+page.svelte`, `simulasi/+page.svelte`, `review/[sesiId]/+page.svelte`: merender gambar opsi A–E (`<img>`) jika `opt.imageUrl` tersedia.
  - `tools/kurator/generate_figural.js` + `Makefile` (`generate-figural`, `curate-figural`): men-generate **12 soal TIU Figural CPNS 2026** (6 Matriks 3×3, 4 Serial Gambar, 2 Analogi Gambar) lengkap dengan **12 SVG soal + 60 SVG opsi A–E** di `app/static/images/figural/` dan `tools/kurator/data/bank_soal_figural.csv`.
- **Verifikasi:** `generate_figural.js` sukses (12 soal + 60 SVG opsi) & `svelte-check` 0 errors.

### [2026-12-11 14:21 WIB] — Prompt `.md` Kurasi X-Ray untuk Gemini Task / Chat
- **Stage:** Workflow Optimization (`tools/kurator/PROMPT_KURASI_XRAY.md`)
- **Perubahan:** Membuat `tools/kurator/PROMPT_KURASI_XRAY.md` berisi instruksi kurasi Mode X-Ray berformat JSON array yang 100% kompatibel dengan `validate_xray.js` dan `export_sql.js` agar proses kurasi bank soal utama (`2.822` soal) bisa dipercepat via Gemini Task / Chat batching (1× upload `bank_soal_siap_kurasi.csv`, proses per 25 baris dengan cukup mengetik `lanjut`).

### [2026-12-11 16:52 WIB] — Google OAuth Login, Email Verification, Forgot/Reset Password, & Security Hardening
- **Stage:** Auth & Security Hardening (Persiapan Deploy)
- **Perubahan:**
  - `db/migrations/0002_auth_security.sql`: menambah `email_verified`, `google_id` pada `users`, serta tabel `auth_tokens` (token SHA-256 single-use) dan `rate_limits` (anti brute-force di D1).
  - `app/src/lib/server/auth.ts` & `email.ts`: validasi email ketat, password policy (min 8 karakter, huruf + angka), rate limiter D1, token hash SHA-256, pencabutan sesi saat reset sandi, dan integrasi Resend API (fallback log di dev lokal).
  - `app/src/routes/api/auth/`: menambah `google/`, `google/callback/`, `forgot-password/`, `reset-password/`, serta hardening `register/` dan `login/`.
  - `app/src/routes/auth/`: UI tombol **Masuk dengan Google**, tab **Lupa Kata Sandi**, halaman `/auth/reset-password`, dan `/auth/verify-email`.
  - `app/src/hooks.server.ts`: menambah header `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
  - `docs/DEPLOY.md`: menambah panduan set `wrangler secret put` untuk Google OAuth & Resend API.
- **Verifikasi:** `svelte-check` (**0 errors, 0 warnings**) & `vite build` (`@sveltejs/adapter-cloudflare` sukses dalam 3.75s).

### [2026-12-11 17:10 WIB] — Rebranding **Doktor CPNS**, Redesign Editorial Anti-Slop, & Mode Terang/Gelap
- **Stage:** UI/UX Redesign & Brand Identity
- **Perubahan:**
  - Rebranding penuh ke **Doktor CPNS** (`app.html`, `manifest.webmanifest`, `favicon.svg`, `+layout.svelte`, email transaksional, dan seluruh halaman).
  - Menambahkan **Mode Terang & Mode Gelap** anti-FOUC (`app.html` inline script + `app/src/lib/stores/theme.svelte.ts` + Tailwind v4 `@custom-variant dark` + tombol toggle di header).
  - Tipografi **Plus Jakarta Sans** + **JetBrains Mono** dengan palet editorial paper/ink (`#F8F9FA` light / `#0B0F14` dark) dan aksen clinical teal (`#0D9488`), menghapus gaya neon AI-slop di seluruh halaman (`+page`, `latihan`, `simulasi`, `review`, `analitik`, `auth`, `XRayHighlighter`, `XRayPanel`, `GuestGateModal`).
- **Verifikasi:** `svelte-check` (**0 errors, 0 warnings**) & `vite build` (`@sveltejs/adapter-cloudflare` sukses dalam 3.48s).

### [2026-12-11 17:17 WIB] — Sistem 3 Paket Akun & Webhook SociaBuzz TRIBE (Min. Rp 10.000)
- **Stage:** Monetization & Access Control
- **Perubahan:**
  - `db/migrations/0003_account_tiers.sql`: menambah kolom `tier` (`free` | `supporter`), `supporter_since` pada `users`, dan tabel `supporter_payments` untuk pencatatan idempoten callback SociaBuzz.
  - Kuota 3 tingkat: Tamu (`10` soal total), Akun Login `free` (`110` soal/hari = 1 modul penuh, reset 00:00 WIB), dan Akun Bebas `supporter` (Unlimited).
  - `app/src/routes/api/webhook/sociabuzz/+server.ts`: verifikasi token header/body `SOCIABUZZ_WEBHOOK_TOKEN`, cocokkan `email_supporter` & akumulasi `amount_raw >= 10000`, langsung upgrade akun + *auto-claim* saat pendaftaran baru jika user support sebelum mendaftar.
  - `app/src/routes/paket/+page.svelte`, `DailyLimitModal.svelte`, & badge status paket di header.
  - Pembaruan `app/.dev.vars.example` dan `docs/DEPLOY.md`.
- **Verifikasi:** `svelte-check` (**0 errors, 0 warnings**) & `vite build` (`@sveltejs/adapter-cloudflare` sukses dalam 3.51s).

### [2026-12-11 18:12 WIB] — 4 Fitur Calon Peserta CPNS (Reset Diagnosa, Passing Grade 2026, Terapi Soal Salah, Bookmark & Shortcut Keyboard)
- **Stage:** Feature Pack / Candidate UX
- **Perubahan:**
  - `db/migrations/0004_candidate_features.sql`: menambah `diagnosa_reset_at` pada `users` (reset baseline analitik tanpa mereset kuota harian 1 modul) dan tabel `bookmarks`.
  - **Reset Diagnosa (Khusus Login):** `POST /api/analitik/reset` + dialog konfirmasi di `/analitik` + filter timestamp pada `getAnalitikUser()`.
  - **Status Ambang Batas 2026:** Kalkulasi Passing Grade resmi KepmenPANRB 674/2026 (TWK ≥ 65, TIU ≥ 80, TKP ≥ 166) beserta proyeksi setara 110 soal di `/review/[sesiId]`.
  - **Mode Terapi Soal Salah:** Filter `/latihan?mode=terapi` & `&pengecoh=<tipe>` terhubung langsung dari kartu jebakan di `/analitik`.
  - **Bookmark & Keyboard Shortcuts:** `POST /api/bookmarks/toggle`, tab `Tersimpan` di `/latihan`, tombol Simpan per soal, serta shortcut keyboard (`A–E`, `Enter`/`→`/`←`, `X`, `B`, `R`) di `/latihan` dan `/simulasi`.
- **Verifikasi:** `svelte-check` (**0 errors, 0 warnings**) & `vite build` (`@sveltejs/adapter-cloudflare` sukses dalam 3.58s).

### [2026-12-11 18:22 WIB] — Pentest Menyeluruh & Patch Keamanan, SEO, serta Halaman Pendukung
- **Stage:** Security Audit (Pre-Production), SEO, & Legal Pages
- **Temuan Pentest & Patch yang Diterapkan:**
  1. **Guest & Anti-Scraping (`api/latihan/answer`):** Menambahkan validasi bijeksi ketat pada `optionMap` (mencegah manipulasi peta opsi A–E), membatasi query hanya pada soal `status_kurasi = 'verified'`, dan rate limiter anti-scraping per IP (`60 req / 5 mnt`).
  2. **Simulasi Replay & Duplikasi (`api/simulasi/submit`):** Menambahkan blokir double-submit (`409 Conflict` bila `sesi.status === 'selesai'`) dan deduplikasi `id_soal` per submit.
  3. **Webhook SociaBuzz (`api/webhook/sociabuzz`):** Menambahkan batas ukuran payload (`64 KB`) dan penolakan nominal `<= 0` agar total akumulasi support tidak bisa dimanipulasi ke nilai negatif.
  4. **XSS/HTML Injection Email (`register`, `forgot-password`):** Menambahkan `escapeHtml()` pada nama pengguna di email transaksional.
  5. **CSRF & Security Headers (`hooks.server.ts`, `vite.config.ts`):** Menambahkan Origin check pada seluruh request mutasi (kecuali `/api/webhook/*`), `Content-Security-Policy`, `build.sourcemap: false`, dan validasi eksistensi soal di `api/bookmarks/toggle`.
- **SEO & Halaman Pendukung:**
  - `app/static/robots.txt` (izinkan halaman publik, disallow `/api/`, `/auth/`, `/review/`, `/analitik`, & blokir AI training scrapers `GPTBot`, `CCBot`, `ClaudeBot`, `Bytespider`, `PerplexityBot`).
  - `app/src/routes/sitemap.xml/+server.ts`, Open Graph, Twitter Card, & canonical URL di `+layout.svelte`.
  - Halaman baru: `/tentang`, `/privacy`, dan `/terms` terhubung di footer global.
- **Verifikasi:** `svelte-check` (**0 errors, 0 warnings**) & `vite build` (`@sveltejs/adapter-cloudflare` sukses dalam 3.43s).

### [2026-12-11 18:32 WIB] — Folder `batches/` & Script `merge_batches.js`
- **Stage:** Data Ingestion Tooling
- **Perubahan:** Membuat folder `tools/kurator/data/batches/`, script `tools/kurator/merge_batches.js` (otomatis gabung semua `batch*.json`, deduplikasi `id_soal`, validasi X-Ray, ekspor `soal_terkurasi_2026.json` & `db/seeds/seed_2026.sql`, serta pisahkan item gagal ke `soal_gagal_validasi.json`), dan target `make merge-batches` di `Makefile`.
- **Verifikasi:** `node --check` & dry-run lolos.

### [2026-12-11 18:40 WIB] — Auto-Invalidasi Cache KV Saat Jumlah Soal D1 Berubah
- **Stage:** Bug Fix / Cache Coherence
- **Masalah:** Setelah seed 893 soal dari `db/seeds/seed_2026.sql`, UI masih menampilkan 18 soal karena cache KV `verified_soal_bank_v1` belum kedaluwarsa (TTL 3600 detik).
- **Perubahan:** Memperbarui `getVerifiedSoalBank()` di `app/src/lib/server/db.ts` agar membandingkan panjang array KV dengan `COUNT(*)` soal `verified` di D1; jika berbeda, cache KV otomatis diperbarui dari D1.
- **Verifikasi:** `svelte-check` 0 errors.

### [2026-12-11 20:03 WIB] — Inisialisasi Git & Sinkronisasi ke GitHub (`ibnu-rusdi911/doktor-cpns`)
- **Stage:** Source Control / Backup
- **Perubahan:** Inisialisasi repository Git (`main`), menambahkan remote `origin` (`git@github.com:ibnu-rusdi911/doktor-cpns.git`), verifikasi `.gitignore` mengecualikan `.env` dan `app/.dev.vars`, serta membuat initial commit.

### [2026-12-11 20:10 WIB] — Fix Header Token SociaBuzz Webhook (`x-sociabuzz-token` & `?token=`)
- **Stage:** Hotfix / Production Integration
- **Masalah:** Test Notifikasi SociaBuzz mengembalikan `401 Unauthorized` karena header/parameter token SociaBuzz menggunakan `x-sociabuzz-token` / query `?token=...`.
- **Perubahan:** Memperluas pembacaan token di `app/src/routes/api/webhook/sociabuzz/+server.ts` untuk mendukung `x-sociabuzz-token`, `x-sociabuzz-webhook-token`, `x-webhook-token`, `Authorization: Bearer`, `url.searchParams.get('token')`, dan `payload.token`.

### [2026-12-11 20:20 WIB] — Tambah Link "Dukung via SociaBuzz" di Footer
- **Stage:** UI Polish
- **Perubahan:** Menambahkan link `Dukung via SociaBuzz ↗` (menggunakan `data.sociabuzzUrl`) pada footer global di `app/src/routes/+layout.svelte`.

### [2026-12-11 20:31 WIB] — Fix SociaBuzz `X-Callback-Token` & Nested Payload Parsing
- **Stage:** Hotfix / Production Webhook
- **Masalah:** Donasi nyata di SociaBuzz tidak memicu upgrade akun karena SociaBuzz mengirim token pada header `X-Callback-Token` dan/atau payload bersarang (`data.supporter.email`, `data.support.amount`).
- **Perubahan:** Menambahkan dukungan header `x-callback-token`, parsing payload flat & nested (`payload.data.*`), `parseAmountIdr()` untuk nominal string/angka, serta structured logging di `app/src/routes/api/webhook/sociabuzz/+server.ts`.

## 2026-12-11 — Fix Prioritas Nominal Gross (`amount`) & Fallback Email Webhook SociaBuzz
- **File diubah:** `app/src/routes/api/webhook/sociabuzz/+server.ts`
- **Masalah:**
  1. Sebelumnya `amount_settled` diprioritaskan di atas `amount`. Pada transaksi asli SociaBuzz, `amount_settled` sudah dipotong fee platform 5% (mis. donasi Rp 10.000 menjadi `9500`), sehingga tidak memenuhi ambang batas `SUPPORTER_MIN_AMOUNT` (`10000`).
  2. Jika field `email_supporter` kosong, email yang ditulis supporter di kolom pesan (`message`) belum ikut terdeteksi.
- **Perbaikan:**
  - Prioritas parsing nominal diubah menjadi `payload.amount` → `payload.amount_raw` → `data.amount` → `amount_settled`.
  - Ditambahkan fallback regex untuk mengekstrak alamat email dari `message` jika `email_supporter` kosong.
- **Verifikasi:** `npm --prefix app run check` lolos (0 error, 0 warning).

## 2026-12-11 — Ubah `SUPPORTER_MIN_AMOUNT` ke Rp 1.000 (Single Source of Truth) & Tambah Log Diagnostik Webhook
- **File diubah:**
  - `app/src/lib/types/skd.ts`: `SUPPORTER_MIN_AMOUNT` diubah dari `10000` ke `1000` untuk pengujian transaksi asli SociaBuzz.
  - `app/src/lib/server/auth.ts`: `claimPendingSupporterTier` memakai `SUPPORTER_MIN_AMOUNT` agar satu sumber kebenaran.
  - `app/src/routes/terms/+page.svelte`: nominal minimum supporter sekarang dinamis dari `SUPPORTER_MIN_AMOUNT`.
  - `app/src/routes/api/webhook/sociabuzz/+server.ts`: tambah log `[sociabuzz] Webhook diproses` berisi `txId`, `email`, `amountIdr`, `insertedRows`, `totalSupported`, `minAmount`, dan `upgraded`.
- **Verifikasi:** `npm --prefix app run check` lolos (0 error, 0 warning).

## 2026-12-11 — Fix Root Cause Tabrakan `tx_id` Webhook SociaBuzz (`id: 2348633204`)
- **Root cause (terbukti dari Cloudflare Logs):** SociaBuzz mengirim `"id": "2348633204"` yang sama antara *Test Notifikasi* (`jessica@example.com`) dan transaksi asli (`choirulanamnasrudin@gmail.com`), sehingga `INSERT OR IGNORE INTO supporter_payments` selalu bentrok Primary Key (`insertedRows: 0`, `totalSupported: 0`).
- **Perbaikan (`app/src/routes/api/webhook/sociabuzz/+server.ts`):** `txId` kini dibentuk sebagai `sb_${rawId}_${sha256(rawId|createdAt|email|amountIdr|message).slice(0,16)}` sehingga tetap idempoten untuk retry webhook yang sama, tapi unik untuk setiap transaksi berbeda.
- **Verifikasi:** `npm --prefix app run check` lolos (0 error, 0 warning).

## 2026-12-11 — Tampilkan Minimal Rp 10.000 pada Halaman `/paket`
- **File diubah:** `app/src/routes/paket/+page.svelte`
- **Perubahan:** Tampilan nominal minimum Akun Bebas di halaman `/paket` diset ke `Rp 10.000` sesuai permintaan user; logika threshold backend (`SUPPORTER_MIN_AMOUNT = 1000`) dibiarkan tetap.
- **Verifikasi:** `npm --prefix app run check` lolos (0 error, 0 warning).

## 2026-12-11 — Aktivasi Custom Domain `https://doktor-cpns.my.id` & Update `robots.txt`
- **File diubah:** `app/static/robots.txt`
- **Perubahan:** Mengubah baris `Sitemap:` menjadi URL absolut `https://doktor-cpns.my.id/sitemap.xml` sesuai standar Google Search Console setelah custom domain `doktor-cpns.my.id` aktif di Cloudflare Workers.

## 2026-12-11 — Tambah File Verifikasi Google Search Console
- **File baru:** `app/static/google1e9c70fd9ce1a7a9.html` untuk verifikasi kepemilikan `https://doktor-cpns.my.id` di Google Search Console.

## 2026-12-11 — Auto-Normalizer `merge_batches.js` (Selamatkan 507 dari 512 Soal Gagal Validasi)
- **File diubah:** `tools/kurator/merge_batches.js`
- **Temuan:** 500 soal pada `batch51`–`batch70` gagal validasi hanya karena output AI chat meletakkan field X-Ray datar di root (tanpa pembungkus `xray_json`), `analisis_opsi` berbentuk object `{A..E}`, dan `catatan_singkat` kosong; 7 soal lain hanya slip enum `tipe_pengecoh` minor atau 1 frasa `kata_kunci` meleset.
- **Perbaikan:** Ditambahkan fungsi `normalizeSoalItem()` untuk membungkus field X-Ray datar ke `xray_json`, konversi `analisis_opsi` object ke array 5 opsi, melengkapi `catatan_singkat`, memetakan slip enum `jebakan_negasi_atau_dikotomi` → `semantic_trap`, dan menyaring frasa meleset jika masih ada kata kunci valid.
- **Hasil (`node tools/kurator/merge_batches.js`):** 70 batch (1.750 soal) → **1.745 lolos validasi** (`verified`: 1.250 [TWK 697, TIU 409, TKP 144]; `perlu_review`: 495), hanya **5 soal** yang memang teks OCR 2-kolomnya rusak parah (`TWK-1589`, `TWK-1593`, `TWK-1601`, `TWK-1605`, `TWK-1629`) tetap dibuang. `db/seeds/seed_2026.sql` sudah ter-generate ulang.

## 2026-12-11 — Enhancement Mobile UX Pemula, Panduan `/panduan`, & Fitur Share Kartu Skor Socmed
- **Komponen & halaman baru:**
  - `app/src/lib/components/ShareScoreCard.svelte`: Generator Kartu Skor PNG 1080×1350 client-side (HTML5 Canvas) + tombol bagikan 1 klik ke WhatsApp, Web Share API (`navigator.share` dengan file PNG untuk IG Story/WA), Telegram, X, Download PNG, & Salin Teks.
  - `app/src/routes/panduan/+page.svelte`: Halaman panduan ramah pemula & HP (3 langkah mulai, penjelasan TWK/TIU/TKP & Passing Grade 2026, bedanya Latihan/Simulasi/Nilai, cara pasang ke Layar Utama HP Android/iPhone, & FAQ).
- **Enhancement Mobile UX:**
  - `app/src/routes/+layout.svelte`: Bottom Navigation Bar khusus HP (`md:hidden`), badge kuota/tier selalu terlihat di layar HP, dan tombol cepat `?` ke `/panduan`.
  - `app/src/routes/+page.svelte`: Penyederhanaan bahasa Beranda untuk peserta CPNS awam, 3 langkah cara pakai, tombol CTA jelas, & blok ajak teman ke WA.
  - `app/src/routes/latihan/+page.svelte`: Tips pemula 1x tampil, tombol ukuran huruf (`A+ Besar / A− Normal`), label pengecoh bahasa Indonesia di depan, & sticky bar "Soal Berikutnya →" di HP.
  - `app/src/routes/review/[sesiId]/+page.svelte` & `app/src/routes/analitik/+page.svelte`: Integrasi `ShareScoreCard` untuk promosi organik hasil simulasi & rapor persiapan.
  - `app/src/routes/sitemap.xml/+server.ts` & `app/static/robots.txt`: Daftarkan `/panduan` untuk SEO.

## 2026-12-11 — Upgrade `/latihan` ke Paket CAT Mini (10/20/30 Soal) + L1 In-Isolate Cache `db.ts`
- **File diubah:**
  - `app/src/lib/server/db.ts`: Tambah L1 in-memory isolate cache 60 detik pada `getVerifiedSoalBank()` (mengurangi D1 & KV reads >95% saat trafik ramai) + helper `getAnsweredSoalIds()`.
  - `app/src/routes/latihan/+page.server.ts`: Ubah loader dari seluruh bank soal (1.250+) menjadi Paket CAT Mini proporsional TWK/TIU/TKP (default 20 soal, pilihan 10/20/30) dengan prioritas soal yang belum pernah dikerjakan. Payload HP turun ~95% & mencegah scraping massal.
  - `app/src/routes/latihan/+page.svelte`: Tambah navigasi nomor bergaya CAT (`1`–`20`), pemilih jumlah paket (`10`/`20`/`30`), tombol `↻ Paket Baru`, dan layar Ringkasan Akhir Paket lengkap dengan `ShareScoreCard`.
- **Verifikasi:** `npm --prefix app run check` (0 error, 0 warning) & `npm --prefix app run build` lolos.

## 2026-12-12 — Merge Lengkap 113 Batch (2.822 Soal) + Dukungan Alias `xray_pola`
- **File diubah:** `tools/kurator/merge_batches.js`
- **Perubahan:** Tambah fallback alias key `xray_pola` / `xray` ke `xray_json` untuk menyelamatkan 172 soal pada `batch107`–`batch113`.
- **Hasil (`node tools/kurator/merge_batches.js`):** 113 batch (`2.822` soal unik) → **2.816 lolos validasi (99,79%)** di `db/seeds/seed_2026.sql`:
  - **`verified` (langsung aktif di aplikasi):** **1.938 soal** (TWK: 783, TIU: 423, TKP: 732)
  - **`perlu_review`:** 878 soal
  - **Gagal (OCR rusak / slip peran):** 6 soal
