#!/usr/bin/env python3
"""
Konversi PDF / DOCX / TXT soal CPNS menjadi Markdown menggunakan microsoft/markitdown (100% lokal, 0 token).

Penggunaan:
  python3 pdf_to_md.py                      # Proses semua file di folder inbox/
  python3 pdf_to_md.py inbox/modul_skd.pdf  # Proses 1 file tertentu
"""

import sys
from pathlib import Path
from markitdown import MarkItDown

SUPPORTED_EXTS = {".pdf", ".docx", ".pptx", ".txt", ".md"}
BASE_DIR = Path(__file__).resolve().parent
INBOX_DIR = BASE_DIR / "inbox"
OUT_DIR = BASE_DIR / "out"


def convert_file(md: MarkItDown, src: Path, out_dir: Path) -> bool:
    if not src.exists():
        print(f"[ERROR] File tidak ditemukan: {src}")
        return False

    print(f"▶ Mengonversi: {src.name} ...")
    try:
        result = md.convert(str(src))
        content = (result.text_content or "").strip()
    except Exception as exc:
        print(f"[ERROR] Gagal mengonversi {src.name}: {exc}")
        return False

    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / f"{src.stem}.md"
    out_path.write_text(content + "\n", encoding="utf-8")

    char_count = len(content)
    if char_count < 100:
        print(
            f"[WARN]  {src.name} hanya menghasilkan {char_count} karakter!\n"
            f"        Kemungkinan ini PDF hasil scan/foto (image-only).\n"
            f"        MarkItDown bawaan tidak menjalankan OCR lokal — gunakan PDF teks digital atau OCR terlebih dahulu."
        )
    else:
        print(f"[OK]    Tersimpan di out/{out_path.name} ({char_count:,} karakter)")

    return True


def main() -> int:
    md = MarkItDown()
    args = sys.argv[1:]

    if args:
        targets = [Path(a) if Path(a).is_absolute() else BASE_DIR / a for a in args]
    else:
        INBOX_DIR.mkdir(parents=True, exist_ok=True)
        targets = sorted(
            p for p in INBOX_DIR.iterdir()
            if p.is_file() and p.suffix.lower() in SUPPORTED_EXTS
        )

    if not targets:
        print("ℹ Belum ada file PDF/DOCX di tools/kurator/inbox/.")
        print("  Taruh file PDF soal CPNS ke tools/kurator/inbox/ lalu jalankan: make pdf-to-md")
        return 0

    ok = 0
    for src in targets:
        if convert_file(md, src, OUT_DIR):
            ok += 1

    print(f"\nSelesai: {ok}/{len(targets)} file berhasil dikonversi ke tools/kurator/out/")
    return 0 if ok == len(targets) else 1


if __name__ == "__main__":
    sys.exit(main())
