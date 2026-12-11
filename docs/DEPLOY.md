# Panduan Lokal (Docker) & Deploy Manual ke Cloudflare Free Tier

> Mengacu pada standar DevOps & Security di [docs/BLUEPRINT.md](BLUEPRINT.md). Deployment produksi dilakukan **secara manual oleh manusia** setelah seluruh gerbang QA & Security lulus.

---

## 1. Menjalankan di Lokal (Docker — Node Active LTS + Security Patch)

Container menggunakan **`node:lts-bookworm-slim`** (Active LTS terbaru dengan patch keamanan Node.js & Debian OS terbaru), sehingga tidak bergantung pada versi Node.js di laptop kamu.

Dari folder root proyek (`CPNS/`):

```bash
make up
# atau:
docker compose up --build
```

Container `skd-xray-web` akan otomatis:
1. Menjalankan migrasi D1 lokal (`db/migrations/0001_init.sql`).
2. Mengisi 18 soal sampel (`db/seeds/seed_sample.sql`) jika database masih kosong.
3. Menjalankan SvelteKit dev server di **`http://localhost:5173`**.

Data latihan & akun tersimpan di Docker volume `d1_local_state` sehingga tidak hilang saat container di-restart.

---

## 2. Alur Menambah Soal Baru dari PDF (MarkItDown + Kurator AI Offline di Docker)

1. Build image `kurator` sekali (berisi Node Active LTS + Python `microsoft/markitdown[pdf]`):
   ```bash
   make build-kurator
   ```
2. Taruh file `.pdf` / `.docx` soal CPNS ke `tools/kurator/inbox/`, lalu konversi ke Markdown secara lokal (**0 token**):
   ```bash
   make pdf-to-md    # tools/kurator/inbox/*.pdf -> tools/kurator/out/*.md
   ```
   *(Jika muncul peringatan `< 100 karakter`, artinya PDF tersebut hasil scan/foto tanpa layer teks.)*
3. Salin `.env.example` menjadi `.env` di folder root dan isi `GEMINI_API_KEY` (jangan pernah commit `.env`).
4. Ekstrak Markdown menjadi draf CSV terstruktur (`tools/kurator/out/draft_soal.csv`) lalu **review manual** kunci jawaban & bobot TKP 1–5 (Ground Truth), kemudian gabungkan ke `tools/kurator/data/bank_soal_mentah.csv`:
   ```bash
   make md-to-csv    # out/*.md -> out/draft_soal.csv (Gemini Flash)
   ```
5. Jalankan kurasi Mode X-Ray, validasi, ekspor SQL, dan muat ke D1 lokal:
   ```bash
   make curate       # CSV -> xray_json via Gemini Pro (0 token saat runtime web)
   make validate     # Validasi frasa kata kunci, 10 enum pengecoh, & bobot TKP 1-5
   make export-sql   # Ekspor ke db/seeds/seed_sample.sql
   make seed         # Muat soal baru ke D1 lokal
   ```

---

## 3. Pre-Deploy Security & QA Gate (Wajib Sebelum Deploy)

Sesuai standar `10-security-agent.md`, `11-devops-agent.md`, dan `18-testing-standard.md`, pastikan checklist ini lulus sebelum deploy produksi:

- [ ] **Validasi Bank Soal:** `make validate` → 0 soal gagal.
- [ ] **Type-Check & Build:** `make check` → `svelte-check` 0 errors dan `vite build` sukses.
- [ ] **Audit Secret & Konfigurasi:** Tidak ada `.env`, API key, atau kredensial di repository; `app/wrangler.jsonc` sudah diisi `database_id` D1 dan `id` KV yang benar.
- [ ] **Security Headers & Cookie:** Pastikan tidak mengubah `httpOnly: true` dan `secure: url.protocol === 'https:'` di `hooks.server.ts` & `auth.ts`.
- [ ] **Functional Smoke Test Lokal:** Kuota 10 soal tamu memicu modal login → daftar akun memigrasikan riwayat → halaman `/analitik` menampilkan profil pengecoh.

---

## 4. Deploy Manual ke Cloudflare Free Tier (Kontrol Penuh)

Pastikan kamu sudah memiliki akun gratis di [dash.cloudflare.com](https://dash.cloudflare.com). Jalankan dari folder `app/` (atau melalui `docker compose exec web ...`):

```bash
cd app
```

### Langkah 1 — Login Wrangler
```bash
npx wrangler login
```

### Langkah 2 — Buat Database D1 (Gratis: 5 GB, 5 Juta Reads/hari)
```bash
npx wrangler d1 create skd_xray_db
```
Salin `database_id` yang muncul, lalu tempel menggantikan `REPLACE_WITH_YOUR_D1_DATABASE_ID` di `app/wrangler.jsonc`.

### Langkah 3 — Buat Namespace KV untuk Cache Paket Soal (Gratis: 100k Reads/hari)
```bash
npx wrangler kv namespace create CACHE_KV
```
Salin `id` yang muncul, lalu tempel menggantikan `REPLACE_WITH_YOUR_KV_NAMESPACE_ID` di `app/wrangler.jsonc`.

### Langkah 4 — Jalankan Migrasi & Seed ke D1 Produksi (Remote)
```bash
npm run db:migrate:remote
npm run db:seed:remote
```

### Langkah 4b — Set Secrets untuk Google Login & Email Reset Password (Opsional tapi Direkomendasikan)
Agar tombol **Masuk dengan Google** dan pengiriman email **Verifikasi / Reset Sandi** aktif di produksi (0 biaya di Cloudflare Secrets & Resend Free Tier):

1. Buat OAuth Client ID di [Google Cloud Console](https://console.cloud.google.com/apis/credentials) dengan **Authorized redirect URI**:
   `https://skd-xray-cpns-2026.<subdomain>.workers.dev/api/auth/google/callback`
2. Daftarkan secret ke Cloudflare Workers (jangan pernah taruh di `wrangler.jsonc`):
   ```bash
   npx wrangler secret put GOOGLE_CLIENT_ID
   npx wrangler secret put GOOGLE_CLIENT_SECRET
   # Opsional untuk kirim email verifikasi & reset password via Resend (gratis 3.000/bln):
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put EMAIL_FROM
   # Untuk aktivasi otomatis Akun Bebas via SociaBuzz TRIBE (min. Rp 10.000):
   npx wrangler secret put SOCIABUZZ_WEBHOOK_TOKEN
   npx wrangler secret put SOCIABUZZ_URL
   ```
3. Di dashboard **SociaBuzz → TRIBE → Integrations → Webhook**, aktifkan Webhook dan isi:
   - **Webhook URL:** `https://skd-xray-cpns-2026.<subdomain>.workers.dev/api/webhook/sociabuzz`
   - **Webhook Token:** samakan dengan nilai `SOCIABUZZ_WEBHOOK_TOKEN` di atas.

### Langkah 5 — Build & Deploy ke Cloudflare Workers
```bash
npm run build
npx wrangler deploy
```

### Langkah 6 — Post-Deploy Verification
Setelah Wrangler menampilkan URL `https://skd-xray-cpns-2026.<subdomain>.workers.dev`:
- [ ] Halaman beranda menampilkan jumlah soal terverifikasi dari D1 remote.
- [ ] Gambar SVG Matriks 3×3 (`/images/figural/matriks_01.svg`) tampil normal.
- [ ] Daftar akun & login berhasil dengan cookie `Secure` + `HttpOnly` aktif di HTTPS.
- [ ] Catat hasil & tanggal deploy di `LOG.md`.
