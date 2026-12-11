#!/usr/bin/env bash
set -euo pipefail

cd /workspace/app

echo "▶ [SKD X-Ray] Memastikan migrasi Cloudflare D1 lokal terpasang..."
npx wrangler d1 migrations apply skd_xray_db --local

# Seed otomatis jika tabel soal_skd masih kosong
COUNT=$(npx wrangler d1 execute skd_xray_db --local --json --command "SELECT COUNT(*) AS c FROM soal_skd;" 2>/dev/null | node -e "
  const fs = require('fs');
  try {
    const data = JSON.parse(fs.readFileSync(0, 'utf8'));
    console.log(data?.[0]?.results?.[0]?.c ?? 0);
  } catch {
    console.log(0);
  }
")

if [ "${COUNT}" = "0" ]; then
  echo "▶ [SKD X-Ray] Bank soal masih kosong — menjalankan seed 18 soal sampel..."
  npx wrangler d1 execute skd_xray_db --local --file=../db/seeds/seed_sample.sql
else
  echo "▶ [SKD X-Ray] Bank soal sudah terisi (${COUNT} soal). Melewati auto-seed."
fi

echo "▶ [SKD X-Ray] Menjalankan SvelteKit dev server di http://0.0.0.0:5173 ..."
exec npm run dev -- --host 0.0.0.0 --port 5173
