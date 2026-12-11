-- 0001_init.sql
-- SKD X-Ray Pattern Trainer (CPNS 2026) - Cloudflare D1 Schema

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  nama TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'peserta',
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kedaluwarsa_pada TEXT NOT NULL,
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS soal_skd (
  id_soal TEXT PRIMARY KEY,
  subtes TEXT NOT NULL CHECK (subtes IN ('TWK', 'TIU', 'TKP')),
  topik_2026 TEXT NOT NULL,
  pertanyaan TEXT NOT NULL,
  gambar_url TEXT,
  opsi_a TEXT NOT NULL,
  opsi_b TEXT NOT NULL,
  opsi_c TEXT NOT NULL,
  opsi_d TEXT NOT NULL,
  opsi_e TEXT NOT NULL,
  kunci_jawaban TEXT CHECK (kunci_jawaban IS NULL OR kunci_jawaban IN ('A', 'B', 'C', 'D', 'E')),
  bobot_tkp_json TEXT,
  pembahasan_dasar TEXT,
  xray_json TEXT NOT NULL,
  status_kurasi TEXT NOT NULL DEFAULT 'draft' CHECK (status_kurasi IN ('draft', 'perlu_review', 'verified')),
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sesi_ujian (
  id_sesi TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('simulasi', 'latihan')),
  subtes_filter TEXT,
  soal_plan_json TEXT NOT NULL,
  mulai_pada TEXT NOT NULL DEFAULT (datetime('now')),
  selesai_pada TEXT,
  skor_twk INTEGER NOT NULL DEFAULT 0,
  skor_tiu INTEGER NOT NULL DEFAULT 0,
  skor_tkp INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'berjalan' CHECK (status IN ('berjalan', 'selesai'))
);

CREATE TABLE IF NOT EXISTS riwayat_jawaban (
  id TEXT PRIMARY KEY,
  sesi_id TEXT,
  user_id TEXT NOT NULL,
  id_soal TEXT NOT NULL,
  jawaban_dipilih TEXT NOT NULL CHECK (jawaban_dipilih IN ('A', 'B', 'C', 'D', 'E')),
  tipe_pengecoh_terpilih TEXT NOT NULL,
  skor_diperoleh INTEGER NOT NULL DEFAULT 0,
  durasi_detik INTEGER NOT NULL DEFAULT 0,
  mode_xray_dipakai INTEGER NOT NULL DEFAULT 0,
  dijawab_pada TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (sesi_id) REFERENCES sesi_ujian(id_sesi) ON DELETE SET NULL,
  FOREIGN KEY (id_soal) REFERENCES soal_skd(id_soal) ON DELETE CASCADE
);

-- Indeks untuk query cepat & hemat row reads di Cloudflare D1 Free Tier
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_soal_subtes_status ON soal_skd(subtes, status_kurasi);
CREATE INDEX IF NOT EXISTS idx_sesi_user ON sesi_ujian(user_id, mulai_pada DESC);
CREATE INDEX IF NOT EXISTS idx_riwayat_user ON riwayat_jawaban(user_id, dijawab_pada DESC);
CREATE INDEX IF NOT EXISTS idx_riwayat_user_pengecoh ON riwayat_jawaban(user_id, tipe_pengecoh_terpilih);
CREATE INDEX IF NOT EXISTS idx_riwayat_sesi ON riwayat_jawaban(sesi_id);
