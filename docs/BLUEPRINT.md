# Blueprint Resmi: SKD X-Ray Pattern Trainer (CPNS 2026)

> **Version:** 1.1.0  
> **Status:** Active (Single Source of Truth)  
> **Reference Standards:** Diadaptasi dari `docs/_reference-blueprint/` (`00-project-rules`, `10-security-agent`, `11-devops-agent`, `14-project-memory`, `16-repository-structure`, `17-coding-standard`, `18-testing-standard`, `19-configuration-standard`)

---

## 1. Master Rules (Aturan Wajib AI Agent & Kontributor)

1. **Single Source of Truth:** Dokumen ini (`docs/BLUEPRINT.md`) adalah acuan utama arsitektur dan spesifikasi. Perubahan arsitektur, skema database, atau kontrak `xray_json` **wajib** memperbarui dokumen ini terlebih dahulu sebelum mengubah kode.
2. **Onboarding Wajib Sebelum Ngoding:** Setiap AI Agent atau model baru yang mengambil alih tugas **wajib** membaca secara berurutan:
   1. `README.md`
   2. `docs/BLUEPRINT.md`
   3. `LOG.md` (untuk melihat status terakhir, keputusan aktif, dan pekerjaan berikutnya)
3. **Project Memory (`LOG.md`):** Setiap perubahan signifikan, perbaikan bug, upgrade dependensi, atau milestone **wajib** dicatat (append-only) ke `LOG.md` agar transisi antar model/agent berjalan tanpa kehilangan konteks.
4. **Scope Control:** Jangan menambahkan dependensi berat atau layanan berbayar di luar batas **Cloudflare Free Tier** tanpa persetujuan eksplisit pengguna.

---

## 2. Spesifikasi Produk & Psikometri CPNS 2026

Mengacu pada **PermenPANRB No. 18 Tahun 2026** & **KepmenPANRB No. 674 Tahun 2026**:

- **Format Ujian:** 110 soal / 100 menit (TWK 30, TIU 35, TKP 45).
- **Mode X-Ray Pola:**
  - **TWK:** *Keyword Highlighter* (`konteks_inti`, `jebakan_negasi_atau_dikotomi`, `indikator_skor_tinggi`, `angka_atau_syarat`) + corong eliminasi opsi berbasis taksonomi pengecoh.
  - **TIU:** *Dual-Track Solver* (Cara Konsep Baku vs Jalur Kilat, target $\le 54$ detik/soal), dukungan visual Matriks $3 \times 3$ (SVG Static Assets), dan Perbandingan Kuantitatif $P, Q, R$.
  - **TKP:** *Matriks Kalibrasi 1–5* (6 ranah kompetensi termasuk *Adaptasi TIK & Etika AI*) dan deteksi bias *faking good* (`heroik_melanggar_sop`, `normatif_tanpa_solusi`).
- **Anti-Mitos Posisi Huruf (Item & Option Shuffling):** Urutan soal dan posisi opsi A–E diacak per sesi; pemetaan `displayKey -> originalKey` disimpan agar penilaian dan analisis X-Ray 100% akurat.
- **Taksonomi Pengecoh Resmi (10 Enum `tipe_pengecoh`):**
  `kunci_terbaik`, `true_but_irrelevant`, `semantic_trap`, `role_mismatch`, `procedural_trap`, `partial_rule_match`, `overgeneralization_or_fallacy`, `heroik_melanggar_sop`, `normatif_tanpa_solusi`, `pasif_lempar_bola`.
- **Analitik Kelemahan Psikometri:** Melacak `tipe_pengecoh_terpilih` dan `topik_2026` dari `riwayat_jawaban` serta rata-rata kecepatan TIU terhadap target 54 detik.

---

## 3. Arsitektur Cloudflare Free Tier & Akses Pengguna

| Komponen | Teknologi | Aturan & Batas Aman |
| :--- | :--- | :--- |
| **Runtime & Frontend** | SvelteKit (`@sveltejs/adapter-cloudflare`) + Tailwind CSS v4 | 100k req/hari, 10 ms CPU/req. |
| **Database** | Cloudflare D1 (`db/migrations/0001_init.sql`) | 5 GB, 5M reads/hari, 100k writes/hari. Wajib pakai indeks. |
| **Cache** | Cloudflare KV (`CACHE_KV`) | Hanya untuk *read-heavy cache* bank soal terverifikasi (hindari write per request karena kuota write 1.000/hari). |
| **Aset Figural** | Cloudflare Static Assets (`app/static/images/figural/*.svg`) | 100% gratis tanpa kartu kredit, 0 egress. Siap migrasi ke R2 kapan saja. |
| **Autentikasi & Kuota** | PBKDF2 Web Crypto API + Session D1 (`users`, `sessions`) | Tamu mendapat **kuota gratis 10 pertanyaan**; soal ke-11 diblokir sampai daftar/login gratis. Progres 10 soal tamu otomatis dimigrasikan ke akun baru. |
| **Kurator AI Offline** | Node.js LTS + Python `microsoft/markitdown[pdf]` (`tools/kurator/`) + `@google/genai` | 0 token untuk PDF→Markdown lokal (`pdf_to_md.py`); `md_to_csv.js` (Gemini Flash) → review manual Ground Truth → `kurator_xray.js` (Gemini Pro) → `validate_xray.js` → `export_sql.js`. |
| **Environment Lokal** | Docker (`node:lts-bookworm-slim` + OS security upgrade) | Terisolasi dari versi Node host; volume terpisah untuk `node_modules` & `.wrangler`. |

---

## 4. Standar Engineering (Adaptasi Reference Blueprint)

### A. Coding Standard (`17-coding-standard.md`)
- Modular, *Single Responsibility*, dan tanpa duplikasi logika.
- **Explicit Error Handling:** Dilarang *silent failure*; error server wajib dicatat secara ringkas tanpa membocorkan informasi sensitif (password/token/secret).
- **Type Safety:** `npm run check` (`svelte-check`) wajib lulus **0 errors** sebelum commit atau deploy.

### B. Security Standard (`10-security-agent.md`)
- **Cookie Security:** `httpOnly: true`, `sameSite: 'lax'`, dan `secure: url.protocol === 'https:'` (otomatis `Secure` di HTTPS produksi Cloudflare, tetap bekerja di `http://localhost:5173`).
- **HTTP Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` diterapkan global di `app/src/hooks.server.ts`.
- **Secret Management (`19-configuration-standard.md`):** Dilarang keras menyimpan API key, token, atau password di repository. Gunakan `.env` lokal (di-ignore Git) dan Cloudflare Secrets di produksi.
- **Container & Runtime Security:** Dockerfile wajib memakai `node:lts-bookworm-slim` disertai `apt-get update && apt-get upgrade -y` untuk patch keamanan OS terbaru.

### C. Testing & QA Standard (`18-testing-standard.md`)
Sebelum deployment manual ke produksi, seluruh gerbang berikut wajib **PASSED**:
1. **Curator Validation:** `make validate` → 100% soal lulus schema, exact-substring `kata_kunci`, 10 enum `tipe_pengecoh`, dan bobot TKP unik 1–5.
2. **Type & Build Check:** `make check` (`svelte-check` = 0 error & `vite build` sukses dengan `@sveltejs/adapter-cloudflare`).
3. **Functional & Security Gate:** Uji kuota 10 soal tamu → blokir soal ke-11 → daftar akun → migrasi riwayat 10 soal → buka 1 modul penuh → verifikasi analitik psikometri.

### D. DevOps & Deployment Control (`11-devops-agent.md`)
- Deployment ke Cloudflare dilakukan **secara manual oleh manusia** mengikuti [docs/DEPLOY.md](DEPLOY.md) agar kontrol produksi tetap penuh.
- Agent tidak boleh menjalankan `wrangler deploy` ke produksi tanpa instruksi eksplisit pengguna.
