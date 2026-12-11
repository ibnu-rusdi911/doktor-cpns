# Prompt Siap Pakai: Konversi Raw Markdown (`.md`) → CSV (`bank_soal_mentah.csv`) via AI Chat

Gunakan prompt di bawah ini di kolom chat AI (Gemini / ChatGPT / Claude) sambil **meng-upload file `.md`** hasil `make pdf-to-md` (dari folder `tools/kurator/out/`).

---

## Prompt (Copy-Paste ke Chat AI)

```text
Saya meng-upload file Markdown mentah hasil ekstraksi PDF soal SKD CPNS.
Tugasmu adalah mengekstrak dan merapikan soal-soal dari file tersebut menjadi format CSV yang siap langsung dipakai oleh sistem kurator `SKD X-Ray CPNS 2026`.

### ATURAN WAJIB:
1. **Format Output:** Keluarkan HANYA SATU blok kode `csv` dengan header persis berikut:
   `id_soal,subtes,topik_2026,pertanyaan,gambar_url,opsi_a,opsi_b,opsi_c,opsi_d,opsi_e,kunci_jawaban,bobot_tkp_json,pembahasan_dasar`
2. **Rekonstruksi Layout 2 Kolom:** File PDF sumber sering berformat 2 kolom sehingga kalimat pertanyaan atau opsi A–E terpotong/berpindah baris. Gabungkan kembali secara utuh tanpa ada kata yang hilang.
3. **Auto-Skip Soal Bermasalah (JANGAN dimasukkan ke CSV):**
   - Soal yang membutuhkan gambar/diagram/matriks figural (mis. "perhatikan gambar berikut").
   - Soal hitungan/matematika yang pecahan, akar, pangkat, atau tabelnya rusak/tidak terbaca akibat konversi PDF.
   - Soal yang opsi A–E-nya tidak lengkap.
4. **Cocokkan Kunci Jawaban di Bagian Akhir (Ground Truth):**
   - Cari daftar kunci jawaban dan pembahasan di halaman-halaman akhir file `.md` lalu pasangkan ke masing-masing soal berdasarkan nomor soalnya.
   - DILARANG mengarang atau menebak kunci jawaban. Jika kunci tidak ditemukan di file, kosongkan kolom `kunci_jawaban` / `bobot_tkp_json` lalu catat nomor soalnya di bawah blok CSV.
5. **Pengembangan Isomorfik Ringan:** Rapikan kalimat dan lakukan parafrase ringan pada nama tokoh/instansi/latar cerita agar lebih segar, TANPA mengubah logika inti, syarat soal, angka hitung, atau kebenaran kunci jawaban.
6. **Aturan Kolom CSV:**
   - `id_soal`: Beri nomor urut per subtes mulai dari `101` (`TWK-101`, `TIU-101`, `TKP-101`, dst.).
   - `subtes`: Wajib salah satu dari `TWK`, `TIU`, atau `TKP`.
   - `topik_2026`: Topik ringkas sesuai kisi-kisi CPNS 2026 (mis. `Nasionalisme & Bela Negara`, `Silogisme`, `Perbandingan Kuantitatif`, `Adaptasi TIK & Etika AI`, `Pelayanan Publik`).
   - `pertanyaan` & `opsi_a`..`opsi_e`: Tulis dalam 1 baris (tanpa Enter/newline di dalam sel). Hapus huruf awal `A.`, `B.`, `C.`, `D.`, `E.` dari teks opsi. Seluruh sel yang mengandung koma atau tanda kutip wajib dibungkus tanda kutip ganda CSV (`"..."`) dengan escape `""`.
   - `gambar_url`: Kosongkan (`""` / kosong di antara koma `,,`).
   - `kunci_jawaban`: Huruf kapital `A`/`B`/`C`/`D`/`E` untuk `TWK` & `TIU`. Kosongkan untuk `TKP`.
   - `bobot_tkp_json`: Khusus `TKP`, isi JSON skor unik 1–5 yang di-escape CSV seperti `"{""A"":1,""B"":5,""C"":3,""D"":4,""E"":2}"`. Jika di file sumber hanya tertulis jawaban terbaik TKP tanpa skor 1–4, kosongkan kolom ini dan catat di luar CSV. Kosongkan untuk `TWK` & `TIU`.
   - `pembahasan_dasar`: Ringkasan pembahasan dari file sumber dalam 1 baris (kosongkan jika tidak ada).

### BATAS PROSES PER BALASAN:
Jika jumlah soal di file sangat banyak (lebih dari 25 soal), proses dulu **soal nomor 1 sampai 25** agar output CSV tidak terpotong di tengah jalan. Setelah selesai, beri tahu saya untuk mengetik "Lanjut nomor 26–50".

Di bawah blok kode `csv`, tuliskan ringkasan singkat:
- Jumlah soal layak yang berhasil diekstrak
- Daftar nomor soal yang di-skip beserta alasannya (gambar / rumus rusak / tidak lengkap)
- Daftar nomor soal yang belum memiliki kunci/bobot TKP lengkap (jika ada)
```

---

## Langkah Setelah Dapat Output CSV dari Chat AI

1. Copy isi blok `csv` (tanpa baris header jika mau digabung, atau simpan sebagai file baru misal `tools/kurator/data/batch_1.csv`).
2. Jalankan kurator X-Ray, validasi, ekspor SQL, dan masukkan ke D1 lokal:
   ```bash
   make curate
   make validate
   make export-sql
   make seed
   ```
   *(Jika disimpan ke file terpisah selain `bank_soal_mentah.csv`, jalankan: `docker compose run --rm kurator node kurator_xray.js data/batch_1.csv data/soal_terkurasi.json`)*
