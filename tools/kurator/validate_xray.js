import fs from 'node:fs';
import path from 'node:path';

export const VALID_PERAN = new Set([
	'konteks_inti',
	'jebakan_negasi_atau_dikotomi',
	'indikator_skor_tinggi',
	'angka_atau_syarat'
]);

export const VALID_TIPE_PENGECOH = new Set([
	'kunci_terbaik',
	'true_but_irrelevant',
	'semantic_trap',
	'role_mismatch',
	'procedural_trap',
	'partial_rule_match',
	'overgeneralization_or_fallacy',
	'heroik_melanggar_sop',
	'normatif_tanpa_solusi',
	'pasif_lempar_bola'
]);

const VALID_OPSI = ['A', 'B', 'C', 'D', 'E'];

/**
 * Validasi satu item soal + xray_json sesuai kontrak SKD X-Ray CPNS 2026.
 * @param {Record<string, any>} item
 * @returns {{ valid: boolean; errors: string[]; warnings: string[] }}
 */
export function validateSoalItem(item) {
	const errors = [];
	const warnings = [];

	if (!item.id_soal) errors.push('id_soal wajib diisi');
	if (!['TWK', 'TIU', 'TKP'].includes(item.subtes)) {
		errors.push(`subtes tidak valid: ${item.subtes}`);
	}
	if (!item.pertanyaan || typeof item.pertanyaan !== 'string') {
		errors.push('pertanyaan wajib berupa string');
	}

	const xray = typeof item.xray_json === 'string' ? JSON.parse(item.xray_json) : item.xray_json;
	if (!xray || typeof xray !== 'object') {
		errors.push('xray_json wajib berupa object JSON valid');
		return { valid: false, errors, warnings };
	}

	// 1. Validasi kata_kunci (frasa harus muncul di pertanyaan)
	if (!Array.isArray(xray.kata_kunci) || xray.kata_kunci.length === 0) {
		errors.push('xray_json.kata_kunci wajib berisi minimal 1 item');
	} else {
		for (const kk of xray.kata_kunci) {
			if (!VALID_PERAN.has(kk.peran)) {
				errors.push(`peran kata_kunci tidak valid: ${kk.peran}`);
			}
			if (!kk.frasa || typeof kk.frasa !== 'string') {
				errors.push('frasa kata_kunci kosong');
			} else if (item.pertanyaan && !item.pertanyaan.includes(kk.frasa)) {
				if (item.pertanyaan.toLowerCase().includes(kk.frasa.toLowerCase())) {
					warnings.push(`frasa "${kk.frasa}" beda huruf besar/kecil dengan teks pertanyaan`);
				} else {
					errors.push(`frasa "${kk.frasa}" tidak ditemukan di teks pertanyaan`);
				}
			}
		}
	}

	// 2. Validasi bobot TKP & kunci jawaban
	let expectedBestOption = item.kunci_jawaban;
	if (item.subtes === 'TKP') {
		if (item.kunci_jawaban !== null && item.kunci_jawaban !== '' && item.kunci_jawaban !== undefined) {
			warnings.push('TKP sebaiknya memiliki kunci_jawaban = null');
		}
		const bobot =
			typeof item.bobot_tkp_json === 'string'
				? JSON.parse(item.bobot_tkp_json)
				: item.bobot_tkp_json;
		if (!bobot || typeof bobot !== 'object') {
			errors.push('TKP wajib memiliki bobot_tkp_json');
		} else {
			const vals = VALID_OPSI.map((o) => bobot[o]).sort((a, b) => a - b);
			if (JSON.stringify(vals) !== JSON.stringify([1, 2, 3, 4, 5])) {
				errors.push(`bobot_tkp_json harus berisi skor unik 1-5 untuk A-E, ditemukan: ${JSON.stringify(bobot)}`);
			}
			expectedBestOption = VALID_OPSI.find((o) => bobot[o] === 5) ?? null;
		}
	} else {
		if (!VALID_OPSI.includes(item.kunci_jawaban)) {
			errors.push(`${item.subtes} wajib memiliki kunci_jawaban A-E`);
		}
	}

	// 3. Validasi analisis_opsi (5 opsi A-E + 10 enum resmi)
	if (!Array.isArray(xray.analisis_opsi) || xray.analisis_opsi.length !== 5) {
		errors.push('xray_json.analisis_opsi harus berisi tepat 5 opsi (A-E)');
	} else {
		const seen = new Set();
		const bestOps = [];
		for (const ao of xray.analisis_opsi) {
			if (!VALID_OPSI.includes(ao.opsi)) errors.push(`opsi tidak valid: ${ao.opsi}`);
			seen.add(ao.opsi);
			if (!VALID_TIPE_PENGECOH.has(ao.tipe_pengecoh)) {
				errors.push(`tipe_pengecoh tidak valid pada opsi ${ao.opsi}: ${ao.tipe_pengecoh}`);
			}
			if (ao.tipe_pengecoh === 'kunci_terbaik') bestOps.push(ao.opsi);
			if (!ao.alasan || ao.alasan.trim().length < 8) {
				warnings.push(`alasan opsi ${ao.opsi} terlalu singkat`);
			}
		}
		if (seen.size !== 5) errors.push('analisis_opsi tidak mencakup semua opsi A-E secara unik');
		if (bestOps.length !== 1) {
			errors.push(`harus ada tepat 1 opsi kunci_terbaik, ditemukan: ${bestOps.join(', ') || '0'}`);
		} else if (expectedBestOption && bestOps[0] !== expectedBestOption) {
			errors.push(`kunci_terbaik (${bestOps[0]}) tidak cocok dengan ground truth (${expectedBestOption})`);
		}
	}

	// 4. Validasi subtes-specific fields
	if (item.subtes === 'TIU') {
		if (!xray.jalur_kilat_tiu || !xray.jalur_kilat_tiu.cara_baku || !xray.jalur_kilat_tiu.trik_cepat) {
			errors.push('Soal TIU wajib mengisi jalur_kilat_tiu (cara_baku, trik_cepat, estimasi_detik)');
		}
		if (xray.kalibrasi_tkp !== null) warnings.push('Soal TIU sebaiknya memiliki kalibrasi_tkp = null');
	} else if (item.subtes === 'TKP') {
		if (!xray.kalibrasi_tkp || !xray.kalibrasi_tkp.ranah_kompetensi || !xray.kalibrasi_tkp.pembeda_skor_5) {
			errors.push('Soal TKP wajib mengisi kalibrasi_tkp');
		}
		if (xray.jalur_kilat_tiu !== null) warnings.push('Soal TKP sebaiknya memiliki jalur_kilat_tiu = null');
	} else {
		if (xray.jalur_kilat_tiu !== null) warnings.push('Soal TWK sebaiknya memiliki jalur_kilat_tiu = null');
		if (xray.kalibrasi_tkp !== null) warnings.push('Soal TWK sebaiknya memiliki kalibrasi_tkp = null');
	}

	if (!xray.pola_prediksi || typeof xray.pola_prediksi !== 'string') {
		errors.push('xray_json.pola_prediksi wajib diisi');
	}

	return { valid: errors.length === 0, errors, warnings };
}

// CLI execution
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
	const inputPath = process.argv[2] || path.resolve('data/soal_terkurasi.json');
	const raw = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));
	let failed = 0;

	for (const item of raw) {
		const res = validateSoalItem(item);
		if (!res.valid) {
			failed++;
			console.error(`[FAIL] ${item.id_soal}:`, res.errors);
		} else if (res.warnings.length > 0) {
			console.warn(`[WARN] ${item.id_soal}:`, res.warnings);
		} else {
			console.log(`[OK]   ${item.id_soal} (${item.subtes} - ${item.topik_2026})`);
		}
	}

	console.log(`\nTotal: ${raw.length} soal | Valid: ${raw.length - failed} | Gagal: ${failed}`);
	if (failed > 0) process.exit(1);
}
