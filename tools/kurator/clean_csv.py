#!/usr/bin/env python3
"""
Pre-Clean & Audit Dataset Soal SKD CPNS 2026 (100% lokal, 0 token).

1. Menandai setiap baris di file arsip penuh (`skd_xray_cpns_full.csv`) dengan kolom `status_audit`:
   - siap_kurasi_2026   : Unik, opsi A-E lengkap, Ground Truth lengkap, selaras kisi-kisi 2026
   - duplikat           : Teks pertanyaan sama persis dengan baris sebelumnya
   - opsi_tidak_lengkap : Salah satu opsi A-E atau pertanyaan kosong
   - topik_lama_2026    : Topik yang sudah dihapus/diganti pada kisi-kisi 2026 (Sinonim/Antonim/Analogi/Sejarah)
   - belum_lengkap_kunci: Selaras 2026, namun kunci_jawaban / bobot_tkp_json belum ada
2. Mengekspor hanya baris `siap_kurasi_2026` ke `bank_soal_siap_kurasi.csv` (dengan 13 kolom standar kurator).
"""

import csv
import json
from collections import Counter
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
FULL_CSV = DATA_DIR / "skd_xray_cpns_full.csv"
READY_CSV = DATA_DIR / "bank_soal_siap_kurasi.csv"

STANDARD_HEADERS = [
    "id_soal",
    "subtes",
    "topik_2026",
    "pertanyaan",
    "gambar_url",
    "opsi_a",
    "opsi_b",
    "opsi_c",
    "opsi_d",
    "opsi_e",
    "kunci_jawaban",
    "bobot_tkp_json",
    "pembahasan_dasar",
]

LEGACY_TOPICS = {
    "Verbal - Sinonim",
    "Analogi & Verbal",
    "Verbal - Analogi",
    "Verbal - Antonim",
    "Sejarah & Hubungan Internasional",
}


def has_valid_ground_truth(row: dict) -> bool:
    subtes = (row.get("subtes") or "").strip().upper()
    if subtes in ("TWK", "TIU"):
        kunci = (row.get("kunci_jawaban") or "").strip().upper()
        return kunci in ("A", "B", "C", "D", "E")
    if subtes == "TKP":
        bobot_raw = (row.get("bobot_tkp_json") or "").strip()
        if not bobot_raw:
            return False
        try:
            obj = json.loads(bobot_raw)
            return sorted(obj.values()) == [1, 2, 3, 4, 5]
        except Exception:
            return False
    return False


def main() -> int:
    if not FULL_CSV.exists():
        print(f"[ERROR] File tidak ditemukan: {FULL_CSV}")
        return 1

    with FULL_CSV.open("r", encoding="utf-8", errors="replace") as f:
        reader = csv.DictReader(f)
        rows = list(reader)

    seen_questions: set[str] = set()
    status_counts: Counter[str] = Counter()
    ready_rows: list[dict] = []

    for row in rows:
        q_norm = " ".join((row.get("pertanyaan") or "").strip().lower().split())
        has_all_opts = bool(q_norm) and all((row.get(f"opsi_{x}") or "").strip() for x in "abcde")
        topik = (row.get("topik_2026") or "").strip()
        is_legacy = topik in LEGACY_TOPICS
        valid_gt = has_valid_ground_truth(row)

        if not has_all_opts:
            status = "opsi_tidak_lengkap"
        elif q_norm in seen_questions:
            status = "duplikat"
        elif is_legacy:
            status = "topik_lama_2026"
        elif not valid_gt:
            status = "belum_lengkap_kunci"
        else:
            status = "siap_kurasi_2026"
            ready_rows.append({h: row.get(h, "") for h in STANDARD_HEADERS})

        if q_norm:
            seen_questions.add(q_norm)

        row["status_audit"] = status
        status_counts[status] += 1

    # Simpan kembali file arsip penuh dengan kolom `status_audit`
    archive_headers = [*STANDARD_HEADERS, "status_audit"]
    with FULL_CSV.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=archive_headers)
        writer.writeheader()
        for r in rows:
            writer.writerow({h: r.get(h, "") for h in archive_headers})

    # Simpan file bersih khusus soal siap kurasi CPNS 2026
    with READY_CSV.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=STANDARD_HEADERS)
        writer.writeheader()
        writer.writerows(ready_rows)

    print("=== Hasil Pre-Clean & Audit CPNS 2026 ===")
    print(f"Total baris arsip (skd_xray_cpns_full.csv) : {len(rows)}")
    for k, v in status_counts.most_common():
        pct = (v / len(rows) * 100) if rows else 0
        print(f"  - {k:<22}: {v:>4} ({pct:.1f}%)")
    print(f"\n[OK] File siap kurasi tersimpan di: {READY_CSV.name} ({len(ready_rows)} soal unik)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
