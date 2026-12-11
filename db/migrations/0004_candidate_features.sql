-- 0004_candidate_features.sql
-- Fitur calon peserta: Reset Diagnosa (anti-abuse kuota harian) & Bookmark Soal Penting

ALTER TABLE users ADD COLUMN diagnosa_reset_at TEXT;

CREATE TABLE IF NOT EXISTS bookmarks (
  user_id TEXT NOT NULL,
  id_soal TEXT NOT NULL,
  dibuat_pada TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, id_soal),
  FOREIGN KEY (id_soal) REFERENCES soal_skd(id_soal) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON bookmarks(user_id, dibuat_pada DESC);
