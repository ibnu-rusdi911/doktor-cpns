import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { Type } from '@google/genai';
import { validateSoalItem } from './validate_xray.js';
import {
	createGeminiClient,
	DEFAULT_DELAY_MS,
	generateWithResilience,
	sleep
} from './gemini_client.js';

const API_KEY = process.env.GEMINI_API_KEY;
const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const FALLBACK_MODELS = (
	process.env.GEMINI_FALLBACK_MODELS || 'gemini-3.6-flash,gemini-3.5-flash,gemini-3.5-flash-lite'
)
	.split(',')
	.map((s) => s.trim())
	.filter(Boolean);
const MODEL_CHAIN = [PRIMARY_MODEL, ...FALLBACK_MODELS];

const INPUT_CSV = process.argv[2] || path.resolve('data/bank_soal_mentah.csv');
const OUTPUT_JSON = process.argv[3] || path.resolve('data/soal_terkurasi.json');

const TIPE_PENGECOH_ENUM = [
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
];

const PERAN_ENUM = [
	'konteks_inti',
	'jebakan_negasi_atau_dikotomi',
	'indikator_skor_tinggi',
	'angka_atau_syarat'
];

const RESPONSE_SCHEMA = {
	type: Type.OBJECT,
	properties: {
		kata_kunci: {
			type: Type.ARRAY,
			items: {
				type: Type.OBJECT,
				properties: {
					frasa: { type: Type.STRING },
					peran: { type: Type.STRING, enum: PERAN_ENUM },
					catatan_singkat: { type: Type.STRING }
				},
				required: ['frasa', 'peran', 'catatan_singkat']
			}
		},
		analisis_opsi: {
			type: Type.ARRAY,
			items: {
				type: Type.OBJECT,
				properties: {
					opsi: { type: Type.STRING, enum: ['A', 'B', 'C', 'D', 'E'] },
					tipe_pengecoh: { type: Type.STRING, enum: TIPE_PENGECOH_ENUM },
					alasan: { type: Type.STRING }
				},
				required: ['opsi', 'tipe_pengecoh', 'alasan']
			}
		},
		jalur_kilat_tiu: {
			type: Type.OBJECT,
			nullable: true,
			properties: {
				cara_baku: { type: Type.STRING },
				trik_cepat: { type: Type.STRING },
				estimasi_detik: { type: Type.INTEGER }
			},
			required: ['cara_baku', 'trik_cepat', 'estimasi_detik']
		},
		kalibrasi_tkp: {
			type: Type.OBJECT,
			nullable: true,
			properties: {
				ranah_kompetensi: { type: Type.STRING },
				pembeda_skor_5: { type: Type.STRING },
				jebakan_umum: { type: Type.STRING }
			},
			required: ['ranah_kompetensi', 'pembeda_skor_5', 'jebakan_umum']
		},
		pola_prediksi: { type: Type.STRING },
		perlu_review_manual: { type: Type.BOOLEAN }
	},
	required: [
		'kata_kunci',
		'analisis_opsi',
		'jalur_kilat_tiu',
		'kalibrasi_tkp',
		'pola_prediksi',
		'perlu_review_manual'
	]
};

const SYSTEM_INSTRUCTION = `Kamu adalah Kurator Psikometri CAT BKN untuk SKD CPNS 2026 (PermenPANRB No. 18/2026 & KepmenPANRB No. 674/2026).
ATURAN WAJIB:
1. GROUND TRUTH: Kunci jawaban (TWK/TIU) atau bobot skor 5 (TKP) yang diberikan adalah KEBENARAN BAKU. Tugasmu membedah MENGAPA opsi tersebut menang dan MENGAPA 4 opsi lainnya gugur menggunakan taksonomi pengecoh resmi. Jangan pernah mengubah kunci.
2. KATA KUNCI PERSIS: Setiap "frasa" pada kata_kunci WAJIB potongan teks persis (exact substring) dari kolom pertanyaan.
3. ANTI-MITOS HURUF: Karena CAT BKN melakukan Item & Option Shuffling, DILARANG menyebut posisi huruf sebagai trik (mis. "biasanya di C").
4. VERIFIKASI & KEJUJURAN: Untuk TIU hitung/kuantitatif, pastikan hitungan baku dan jalur kilat menghasilkan angka persis sama dengan kunci. Jika ada ambiguitas redaksi atau selisih tipis skor 4 vs 5 TKP, set perlu_review_manual = true.
5. NULLABILITY: Isi jalur_kilat_tiu = null jika subtes bukan TIU; isi kalibrasi_tkp = null jika subtes bukan TKP.`;

async function main() {
	if (!API_KEY) {
		console.error('Error: Set environment variable GEMINI_API_KEY di .env terlebih dahulu.');
		process.exit(1);
	}

	const csvContent = fs.readFileSync(INPUT_CSV, 'utf-8');
	const rows = parse(csvContent, {
		columns: true,
		skip_empty_lines: true,
		trim: true
	});

	// Resume otomatis: baca soal yang sudah terkurasi di OUTPUT_JSON agar tidak mengulang dari awal
	const existingMap = new Map();
	if (fs.existsSync(OUTPUT_JSON)) {
		try {
			const prev = JSON.parse(fs.readFileSync(OUTPUT_JSON, 'utf-8'));
			for (const item of prev) {
				existingMap.set(item.id_soal, item);
			}
		} catch {
			// Abaikan jika file lama kosong/rusak
		}
	}

	const ai = createGeminiClient(API_KEY);
	console.log(`Memulai kurasi ${rows.length} soal (${existingMap.size} sudah ada, akan dilewati)...`);
	console.log(`ℹ Model utama: ${PRIMARY_MODEL} | Fallback: ${FALLBACK_MODELS.join(', ')} | Jeda: ${DEFAULT_DELAY_MS} ms\n`);

	let processedNew = 0;

	for (let idx = 0; idx < rows.length; idx++) {
		const row = rows[idx];
		if (existingMap.has(row.id_soal)) {
			continue;
		}

		if (processedNew > 0) await sleep(DEFAULT_DELAY_MS);

		const prompt = `Bedah soal SKD CPNS 2026 berikut ke format xray_json:
ID: ${row.id_soal}
Subtes: ${row.subtes}
Topik 2026: ${row.topik_2026}
Pertanyaan: ${row.pertanyaan}
Opsi A: ${row.opsi_a}
Opsi B: ${row.opsi_b}
Opsi C: ${row.opsi_c}
Opsi D: ${row.opsi_d}
Opsi E: ${row.opsi_e}
Kunci Jawaban (Ground Truth): ${row.kunci_jawaban || 'NULL (TKP)'}
Bobot TKP JSON: ${row.bobot_tkp_json || 'NULL'}
Pembahasan Dasar: ${row.pembahasan_dasar || '-'}`;

		const { response, usedModel } = await generateWithResilience({
			ai,
			models: MODEL_CHAIN,
			label: `${row.id_soal} (${idx + 1}/${rows.length})`,
			contents: prompt,
			config: {
				systemInstruction: SYSTEM_INSTRUCTION,
				responseMimeType: 'application/json',
				responseSchema: RESPONSE_SCHEMA,
				temperature: 0.2
			}
		});

		const xray = JSON.parse(response.text);
		const record = {
			id_soal: row.id_soal,
			subtes: row.subtes,
			topik_2026: row.topik_2026,
			pertanyaan: row.pertanyaan,
			gambar_url: row.gambar_url || null,
			opsi_a: row.opsi_a,
			opsi_b: row.opsi_b,
			opsi_c: row.opsi_c,
			opsi_d: row.opsi_d,
			opsi_e: row.opsi_e,
			kunci_jawaban: row.subtes === 'TKP' ? null : row.kunci_jawaban,
			bobot_tkp_json: row.subtes === 'TKP' ? row.bobot_tkp_json : null,
			pembahasan_dasar: row.pembahasan_dasar || null,
			xray_json: xray,
			status_kurasi: 'verified'
		};

		const check = validateSoalItem(record);
		if (!check.valid || xray.perlu_review_manual) {
			record.status_kurasi = 'perlu_review';
			console.warn(
				`[REVIEW]   ${row.id_soal} (${usedModel}):`,
				check.errors.length ? check.errors : 'ditandai perlu_review_manual'
			);
		} else {
			console.log(`[VERIFIED] ${row.id_soal} (${row.subtes} via ${usedModel})`);
		}

		existingMap.set(record.id_soal, record);
		processedNew++;

		// Simpan progres setiap selesai 1 soal (checkpoint resume aman)
		fs.writeFileSync(OUTPUT_JSON, JSON.stringify([...existingMap.values()], null, 2), 'utf-8');
	}

	console.log(`\nSelesai! Total ${existingMap.size} soal tersimpan di ${OUTPUT_JSON} (+${processedNew} baru).`);
}

main().catch((err) => {
	console.error('\n[ERROR] Kurasi terhenti sementara. Semua soal yang sudah selesai aman tersimpan di soal_terkurasi.json.');
	console.error('        Jalankan ulang `make curate` untuk melanjutkan otomatis dari soal berikutnya.');
	console.error(err);
	process.exit(1);
});
