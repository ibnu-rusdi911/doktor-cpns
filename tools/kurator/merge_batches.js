#!/usr/bin/env node
/**
 * Menggabungkan seluruh file batch*.json di `tools/kurator/data/batches/`,
 * memvalidasi setiap soal terhadap kontrak X-Ray CPNS 2026, lalu:
 *   - Soal 100% valid -> `data/soal_terkurasi_2026.json` + `../../db/seeds/seed_2026.sql`
 *   - Soal gagal validasi (jika ada) -> `data/soal_gagal_validasi.json` (tanpa memblokir soal yang valid)
 */

import fs from 'node:fs';
import path from 'node:path';
import { validateSoalItem, VALID_TIPE_PENGECOH } from './validate_xray.js';

const PERAN_DEFAULT_CATATAN = {
	konteks_inti: 'Konteks utama penentu arah jawaban',
	jebakan_negasi_atau_dikotomi: 'Perhatikan kata negasi atau pengecualian',
	indikator_skor_tinggi: 'Indikator tindakan bernilai paling optimal',
	angka_atau_syarat: 'Angka atau syarat kunci pengerjaan'
};

/**
 * Normalisasi variasi format output AI chat (mis. field xray datar di root,
 * analisis_opsi berbentuk object {A..E}, catatan_singkat kosong, typo enum minor,
 * atau frasa kata_kunci yang tidak persis cocok dengan teks pertanyaan).
 */
function normalizeSoalItem(raw) {
	const item = { ...raw };

	// 1. Jika field X-Ray memakai nama alternatif (`xray_pola` / `xray`) atau diletakkan datar di root, bungkus ke xray_json
	const rawXraySource = item.xray_json ?? item.xray_pola ?? item.xray;
	let xray =
		typeof rawXraySource === 'string'
			? (() => {
					try {
						return JSON.parse(rawXraySource);
					} catch {
						return null;
					}
				})()
			: rawXraySource;

	if (item.xray_pola !== undefined) delete item.xray_pola;
	if (item.xray !== undefined) delete item.xray;

	if (xray && typeof xray === 'object' && item.perlu_review_manual !== undefined && xray.perlu_review_manual === undefined) {
		xray = { ...xray, perlu_review_manual: Boolean(item.perlu_review_manual) };
		delete item.perlu_review_manual;
	}

	if (!xray && (item.kata_kunci || item.analisis_opsi)) {
		xray = {
			kata_kunci: item.kata_kunci ?? [],
			analisis_opsi: item.analisis_opsi ?? [],
			jalur_kilat_tiu: item.jalur_kilat_tiu ?? null,
			kalibrasi_tkp: item.kalibrasi_tkp ?? null,
			pola_prediksi: item.pola_prediksi ?? '',
			perlu_review_manual: Boolean(item.perlu_review_manual)
		};
		delete item.kata_kunci;
		delete item.analisis_opsi;
		delete item.jalur_kilat_tiu;
		delete item.kalibrasi_tkp;
		delete item.pola_prediksi;
		delete item.perlu_review_manual;
	}

	if (!xray || typeof xray !== 'object') {
		return item;
	}

	// 2. Normalisasi analisis_opsi dari object { A: {...}, B: {...} } menjadi array [{ opsi: 'A', ... }]
	if (xray.analisis_opsi && !Array.isArray(xray.analisis_opsi) && typeof xray.analisis_opsi === 'object') {
		const obj = xray.analisis_opsi;
		xray.analisis_opsi = ['A', 'B', 'C', 'D', 'E']
			.filter((k) => obj[k] && typeof obj[k] === 'object')
			.map((k) => ({
				opsi: k,
				tipe_pengecoh: obj[k].tipe_pengecoh,
				alasan: obj[k].alasan ?? ''
			}));
	}

	// 3. Perbaiki slip enum tipe_pengecoh minor (mis. jebakan_negasi_atau_dikotomi -> semantic_trap)
	if (Array.isArray(xray.analisis_opsi)) {
		const expectedBest =
			item.subtes === 'TKP' && item.bobot_tkp_json && typeof item.bobot_tkp_json === 'object'
				? ['A', 'B', 'C', 'D', 'E'].find((k) => item.bobot_tkp_json[k] === 5)
				: item.kunci_jawaban;

		xray.analisis_opsi = xray.analisis_opsi.map((ao) => {
			if (!ao || typeof ao !== 'object') return ao;
			let tipe = ao.tipe_pengecoh;
			if (tipe === 'jebakan_negasi_atau_dikotomi') {
				tipe = 'semantic_trap';
			} else if (!VALID_TIPE_PENGECOH.has(tipe)) {
				tipe = ao.opsi === expectedBest ? 'kunci_terbaik' : 'true_but_irrelevant';
			}
			return { ...ao, tipe_pengecoh: tipe };
		});
	}

	// 4. Lengkapi catatan_singkat kata_kunci & saring frasa yang tidak ditemukan di teks pertanyaan
	if (Array.isArray(xray.kata_kunci)) {
		const pertanyaan = typeof item.pertanyaan === 'string' ? item.pertanyaan : '';
		const pertanyaanLower = pertanyaan.toLowerCase();
		const normalizedKK = xray.kata_kunci
			.filter((kk) => kk && typeof kk === 'object' && typeof kk.frasa === 'string' && kk.frasa.trim())
			.map((kk) => {
				let frasa = kk.frasa.trim();
				if (pertanyaan && !pertanyaanLower.includes(frasa.toLowerCase())) {
					// Coba cocokkan versi tanpa tanda hubung pemenggalan kata (mis. "melin- dungi")
					const compactFrasa = frasa.replace(/-\s+/g, '').replace(/\s+/g, ' ');
					const idx = pertanyaanLower.indexOf(compactFrasa.toLowerCase());
					if (idx !== -1) {
						frasa = pertanyaan.slice(idx, idx + compactFrasa.length);
					}
				}
				return {
					frasa,
					peran: kk.peran,
					catatan_singkat:
						typeof kk.catatan_singkat === 'string' && kk.catatan_singkat.trim()
							? kk.catatan_singkat.trim()
							: PERAN_DEFAULT_CATATAN[kk.peran] || 'Kata kunci analisis soal'
				};
			});

		const matchedKK = normalizedKK.filter((kk) => !pertanyaan || pertanyaanLower.includes(kk.frasa.toLowerCase()));
		// Jika masih ada minimal 1 kata kunci valid yang cocok persis, buang frasa yang meleset
		if (matchedKK.length > 0) {
			xray.kata_kunci = matchedKK;
		} else {
			xray.kata_kunci = normalizedKK;
		}
	}

	item.xray_json = xray;
	return item;
}

const BASE_DIR = path.resolve(new URL('.', import.meta.url).pathname);
const BATCHES_DIR = path.join(BASE_DIR, 'data/batches');
const OUT_VALID_JSON = path.join(BASE_DIR, 'data/soal_terkurasi_2026.json');
const OUT_INVALID_JSON = path.join(BASE_DIR, 'data/soal_gagal_validasi.json');
const OUT_SQL = path.resolve(BASE_DIR, '../../db/seeds/seed_2026.sql');

function sqlEscape(val) {
	if (val === null || val === undefined || val === '') return 'NULL';
	const str = typeof val === 'string' ? val : JSON.stringify(val);
	return `'${str.replace(/'/g, "''")}'`;
}

function stripMarkdownFences(raw) {
	const trimmed = raw.trim();
	const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
	return fenced ? fenced[1].trim() : trimmed;
}

function main() {
	fs.mkdirSync(BATCHES_DIR, { recursive: true });

	const files = fs
		.readdirSync(BATCHES_DIR)
		.filter((f) => f.toLowerCase().endsWith('.json'))
		.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

	if (files.length === 0) {
		console.log('ℹ Belum ada file .json di tools/kurator/data/batches/.');
		console.log('  Pindahkan file batch1_*.json, batch2_*.json, dst. ke sana lalu jalankan: make merge-batches');
		process.exit(0);
	}

	const mergedMap = new Map();
	const brokenFiles = [];
	let totalRawItems = 0;

	for (const file of files) {
		const fullPath = path.join(BATCHES_DIR, file);
		try {
			const raw = stripMarkdownFences(fs.readFileSync(fullPath, 'utf-8'));
			const parsed = JSON.parse(raw);
			const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.soal_list) ? parsed.soal_list : [parsed];
			for (const item of arr) {
				if (!item || typeof item !== 'object') continue;
				totalRawItems++;
				const key = item.id_soal || `${file}#${totalRawItems}`;
				mergedMap.set(key, { ...item, _source_file: file });
			}
		} catch (err) {
			brokenFiles.push({ file, error: err instanceof Error ? err.message : String(err) });
			console.error(`[JSON ERROR] ${file}: ${err instanceof Error ? err.message : err}`);
		}
	}

	const validItems = [];
	const invalidItems = [];
	const subtesCounts = { TWK: 0, TIU: 0, TKP: 0 };

	for (const itemWithMeta of mergedMap.values()) {
		const { _source_file, ...rawItem } = itemWithMeta;
		const item = normalizeSoalItem(rawItem);
		const check = validateSoalItem(item);
		if (check.valid) {
			validItems.push(item);
			if (subtesCounts[item.subtes] !== undefined) subtesCounts[item.subtes]++;
		} else {
			invalidItems.push({
				id_soal: item.id_soal,
				source_file: _source_file,
				errors: check.errors,
				warnings: check.warnings,
				item
			});
		}
	}

	// Simpan soal valid ke JSON
	fs.writeFileSync(OUT_VALID_JSON, JSON.stringify(validItems, null, 2), 'utf-8');

	// Ekspor soal valid ke SQL idempoten untuk D1
	const sqlLines = [
		'-- Auto-generated by tools/kurator/merge_batches.js',
		`-- Total soal valid: ${validItems.length} (TWK: ${subtesCounts.TWK}, TIU: ${subtesCounts.TIU}, TKP: ${subtesCounts.TKP})`,
		''
	];

	for (const item of validItems) {
		const xrayStr = typeof item.xray_json === 'string' ? item.xray_json : JSON.stringify(item.xray_json);
		const bobotStr =
			item.bobot_tkp_json === null || item.bobot_tkp_json === undefined
				? null
				: typeof item.bobot_tkp_json === 'string'
					? item.bobot_tkp_json
					: JSON.stringify(item.bobot_tkp_json);

		sqlLines.push(
			`INSERT OR REPLACE INTO soal_skd (id_soal, subtes, topik_2026, pertanyaan, gambar_url, opsi_a, opsi_b, opsi_c, opsi_d, opsi_e, kunci_jawaban, bobot_tkp_json, pembahasan_dasar, xray_json, status_kurasi) VALUES (` +
				[
					sqlEscape(item.id_soal),
					sqlEscape(item.subtes),
					sqlEscape(item.topik_2026),
					sqlEscape(item.pertanyaan),
					sqlEscape(item.gambar_url),
					sqlEscape(item.opsi_a),
					sqlEscape(item.opsi_b),
					sqlEscape(item.opsi_c),
					sqlEscape(item.opsi_d),
					sqlEscape(item.opsi_e),
					sqlEscape(item.kunci_jawaban),
					sqlEscape(bobotStr),
					sqlEscape(item.pembahasan_dasar),
					sqlEscape(xrayStr),
					sqlEscape(item.status_kurasi || 'verified')
				].join(', ') +
				');'
		);
	}

	fs.mkdirSync(path.dirname(OUT_SQL), { recursive: true });
	fs.writeFileSync(OUT_SQL, sqlLines.join('\n') + '\n', 'utf-8');

	if (invalidItems.length > 0) {
		fs.writeFileSync(OUT_INVALID_JSON, JSON.stringify(invalidItems, null, 2), 'utf-8');
	} else if (fs.existsSync(OUT_INVALID_JSON)) {
		fs.unlinkSync(OUT_INVALID_JSON);
	}

	console.log('\n=== Ringkasan Merge & Validasi Batch ===');
	console.log(`File dibaca        : ${files.length} (rusak JSON: ${brokenFiles.length})`);
	console.log(`Total item unik    : ${mergedMap.size} (dari ${totalRawItems} item mentah)`);
	console.log(
		`Lolos validasi     : ${validItems.length} soal (TWK: ${subtesCounts.TWK}, TIU: ${subtesCounts.TIU}, TKP: ${subtesCounts.TKP})`
	);
	console.log(`Gagal validasi     : ${invalidItems.length} soal`);
	console.log(`\n[OK] JSON valid : tools/kurator/data/soal_terkurasi_2026.json`);
	console.log(`[OK] SQL seed   : db/seeds/seed_2026.sql`);
	if (invalidItems.length > 0) {
		console.warn(`[WARN] Detail soal gagal tersimpan di: tools/kurator/data/soal_gagal_validasi.json`);
	}
	console.log('\nLangkah selanjutnya untuk seed ke D1 lokal:');
	console.log('  docker compose exec web npx wrangler d1 execute skd_xray_db --local --file=../db/seeds/seed_2026.sql');
}

main();
