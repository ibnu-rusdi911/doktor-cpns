.PHONY: up down logs seed check build-kurator pdf-to-md md-to-csv clean-csv generate-figural merge-batches curate curate-ready curate-figural validate export-sql reset-db

# Jalankan aplikasi lokal (auto-migrate + auto-seed D1 lokal)
up:
	docker compose up --build

# Hentikan container
down:
	docker compose down

# Lihat log server web
logs:
	docker compose logs -f web

# Terapkan migrasi & seed ulang soal ke D1 lokal di dalam Docker
seed:
	docker compose exec web npm run db:migrate:local
	docker compose exec web npm run db:seed:local

# Jalankan type-check & build produksi Cloudflare Workers di dalam Docker
check:
	docker compose exec web npm run check
	docker compose exec web npm run build

# Build ulang image kurator (Node Active LTS + Python microsoft/markitdown[pdf])
build-kurator:
	docker compose --profile tools build kurator

# Tahap 1 Ingest PDF (0 token, lokal): tools/kurator/inbox/*.pdf -> tools/kurator/out/*.md
pdf-to-md:
	docker compose run --rm kurator npm run pdf-to-md

# Tahap 2 Structuring (Gemini Flash): tools/kurator/out/*.md -> tools/kurator/out/draft_soal.csv
md-to-csv:
	docker compose run --rm kurator npm run md-to-csv

# Pre-clean & audit arsip CSV -> hasilkan data/bank_soal_siap_kurasi.csv (0 token)
clean-csv:
	docker compose run --rm kurator python3 clean_csv.py

# Tahap 3 Kurator X-Ray (Gemini Pro): data/bank_soal_mentah.csv -> data/soal_terkurasi.json
curate:
	docker compose run --rm kurator npm run curate

# Gabung semua batch*.json di tools/kurator/data/batches/ -> validasi -> db/seeds/seed_2026.sql (0 token)
merge-batches:
	docker compose run --rm kurator node merge_batches.js

# Generate 12 soal TIU Figural SVG (soal + 5 opsi gambar A-E) -> data/bank_soal_figural.csv (0 token)
generate-figural:
	docker compose run --rm kurator node generate_figural.js

# Kurasi 12 soal TIU Figural SVG -> data/soal_terkurasi_figural.json
curate-figural:
	docker compose run --rm kurator node kurator_xray.js data/bank_soal_figural.csv data/soal_terkurasi_figural.json

# Kurasi dataset bersih 2.822 soal (bank_soal_siap_kurasi.csv) -> data/soal_terkurasi_2026.json
curate-ready:
	docker compose run --rm kurator node kurator_xray.js data/bank_soal_siap_kurasi.csv data/soal_terkurasi_2026.json

# Validasi 10 enum tipe_pengecoh, exact substring kata_kunci, & bobot TKP 1-5
validate:
	docker compose run --rm kurator npm run validate

# Ekspor JSON tervalidasi -> db/seeds/seed_sample.sql
export-sql:
	docker compose run --rm kurator npm run export-sql

# Reset database D1 lokal (hapus volume SQLite lokal lalu nyalakan ulang)
reset-db:
	docker compose down -v
	docker compose up --build
