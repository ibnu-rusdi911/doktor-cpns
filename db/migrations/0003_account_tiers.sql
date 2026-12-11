-- 0003_account_tiers.sql
-- Sistem 3 Paket Akun Doktor CPNS: guest (10 soal), free (1 modul/hari = 110 soal), supporter (unlimited via SociaBuzz >= Rp10.000)

ALTER TABLE users ADD COLUMN tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'supporter'));
ALTER TABLE users ADD COLUMN supporter_since TEXT;

CREATE TABLE IF NOT EXISTS supporter_payments (
  tx_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  amount_idr INTEGER NOT NULL,
  supporter_name TEXT,
  message TEXT,
  raw_payload_json TEXT,
  diterima_pada TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_supporter_payments_email ON supporter_payments(email);
