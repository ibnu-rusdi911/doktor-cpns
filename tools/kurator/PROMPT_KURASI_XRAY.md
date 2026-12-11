# Prompt Kurasi Mode X-Ray via Chat AI Browser (1× Upload CSV, Ketik "Lanjut")

**Upload file:** `tools/kurator/data/bank_soal_siap_kurasi.csv` (cukup **1 kali upload** di awal chat).  
**Kenapa CSV (bukan JSONL)?** CSV jauh lebih ringkas dan hemat *context window* dibanding JSONL (JSONL mengulang struktur request di setiap baris). Dengan 1× upload CSV, AI bisa memproses 25 soal per balasan secara berurutan hanya dengan kamu mengetik **`lanjut`**.

---

## Prompt Utama (Copy-Paste Saat Upload `bank_soal_siap_kurasi.csv`)

```markdown
Saya meng-upload file `bank_soal_siap_kurasi.csv` berisi bank soal SKD CPNS 2026 yang sudah bersih.
Tugasmu adalah membedah setiap soal menjadi **JSON Array** untuk fitur **Mode X-Ray Pola** (PermenPANRB No. 18/2026 & KepmenPANRB No. 674/2026).

### PROTOKOL BATCH (WAJIB):
1. Proses **25 soal per balasan** secara berurutan sesuai urutan baris di file CSV.
2. Di **balasan pertama ini**, proses **baris 1 sampai 25**.
3. Setiap kali saya membalas **`lanjut`** (atau **`next`**), langsung proses **25 soal berikutnya** tanpa mengulang soal sebelumnya dan tanpa basa-basi panjang.
4. Di baris paling atas sebelum blok JSON, tulis status singkat:
   `Batch <N>: Baris <awal>–<akhir> (<id_soal_awal> s.d. <id_soal_akhir>)`
5. Di baris paling bawah setelah blok JSON, tulis:
   `Ketik "lanjut" untuk memproses baris <akhir+1>–<akhir+25>.` (atau `SELESAI SEMUA BARIS` jika sudah mencapai akhir file).

### ATURAN KERAS STRUKTUR DATA (HARUS LOLOS VALIDATOR):
1. **GROUND TRUTH TIDAK BOLEH DIUBAH:**
   - Untuk `TWK` & `TIU`: opsi sesuai `kunci_jawaban` WAJIB mendapat `tipe_pengecoh: "kunci_terbaik"`.
   - Untuk `TKP`: opsi bernilai `5` pada `bobot_tkp_json` WAJIB mendapat `tipe_pengecoh: "kunci_terbaik"` (dan `kunci_jawaban: null`).
   - Wajib ada **tepat 1** `kunci_terbaik` dan **tepat 5** entri `analisis_opsi` (`A`, `B`, `C`, `D`, `E`).
2. **EXACT SUBSTRING KATA KUNCI:**
   - Setiap `frasa` di `kata_kunci` **WAJIB potongan teks persis** (*exact case-sensitive substring*) yang ada di dalam `pertanyaan`. Jangan ubah huruf besar/kecil atau memparafrase `frasa`.
3. **ANTI-MITOS HURUF:** DILARANG menyebut posisi huruf sebagai trik (karena CAT BKN mengacak posisi opsi A–E).
4. **ENUM `peran` (hanya 4 nilai ini):**
   `konteks_inti` | `jebakan_negasi_atau_dikotomi` | `indikator_skor_tinggi` | `angka_atau_syarat`
5. **ENUM `tipe_pengecoh` (hanya 10 nilai ini):**
   - Semua: `kunci_terbaik`
   - TWK: `true_but_irrelevant`, `semantic_trap`, `role_mismatch`, `overgeneralization_or_fallacy`
   - TIU: `procedural_trap`, `partial_rule_match`, `overgeneralization_or_fallacy`
   - TKP: `heroik_melanggar_sop`, `normatif_tanpa_solusi`, `pasif_lempar_bola`
6. **ATURAN NULLABILITY PER SUBTES:**
   - `TWK`: `jalur_kilat_tiu: null`, `kalibrasi_tkp: null`.
   - `TIU`: `jalur_kilat_tiu` WAJIB diisi (`cara_baku`, `trik_cepat`, `estimasi_detik` integer), `kalibrasi_tkp: null`. Pastikan hitungan menghasilkan jawaban persis sama dengan `kunci_jawaban`.
   - `TKP`: `jalur_kilat_tiu: null`, `kalibrasi_tkp` WAJIB diisi (`ranah_kompetensi`, `pembeda_skor_5`, `jebakan_umum`).
7. **SALIN DATA ASLI CSV PERSIS:**
   Salin persis `id_soal`, `subtes`, `topik_2026`, `pertanyaan`, `gambar_url` (`null` jika kosong), `opsi_a`..`opsi_e`, `kunci_jawaban`, `bobot_tkp_json`, dan `pembahasan_dasar` (`null` jika kosong). Jika ada soal ambigu, set `perlu_review_manual: true` dan `status_kurasi: "perlu_review"`.

### FORMAT OUTPUT (HANYA 1 BLOK KODE `json` VALID):
```json
[
  {
    "id_soal": "TWK-0101",
    "subtes": "TWK",
    "topik_2026": "...",
    "pertanyaan": "...",
    "gambar_url": null,
    "opsi_a": "...",
    "opsi_b": "...",
    "opsi_c": "...",
    "opsi_d": "...",
    "opsi_e": "...",
    "kunci_jawaban": "B",
    "bobot_tkp_json": null,
    "pembahasan_dasar": "...",
    "status_kurasi": "verified",
    "xray_json": {
      "kata_kunci": [
        {
          "frasa": "potongan teks persis dari pertanyaan",
          "peran": "konteks_inti",
          "catatan_singkat": "..."
        }
      ],
      "analisis_opsi": [
        { "opsi": "A", "tipe_pengecoh": "semantic_trap", "alasan": "..." },
        { "opsi": "B", "tipe_pengecoh": "kunci_terbaik", "alasan": "..." },
        { "opsi": "C", "tipe_pengecoh": "role_mismatch", "alasan": "..." },
        { "opsi": "D", "tipe_pengecoh": "true_but_irrelevant", "alasan": "..." },
        { "opsi": "E", "tipe_pengecoh": "overgeneralization_or_fallacy", "alasan": "..." }
      ],
      "jalur_kilat_tiu": null,
      "kalibrasi_tkp": null,
      "pola_prediksi": "...",
      "perlu_review_manual": false
    }
  }
]
```

Mulai sekarang dengan **Batch 1 (Baris 1–25)**.
```

---

## Setelah Selesai Mengumpulkan Batch JSON

Gabungkan array JSON dari semua batch ke `tools/kurator/data/soal_terkurasi_2026.json`, lalu jalankan:

```bash
docker compose run --rm kurator node validate_xray.js data/soal_terkurasi_2026.json
docker compose run --rm kurator node export_sql.js data/soal_terkurasi_2026.json ../../db/seeds/seed_2026.sql
docker compose exec web npx wrangler d1 execute skd_xray_db --local --file=../db/seeds/seed_2026.sql
```
