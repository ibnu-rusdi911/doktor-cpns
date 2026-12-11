import fs from 'node:fs';
import path from 'node:path';
import { Type } from '@google/genai';
import {
	createGeminiClient,
	DEFAULT_DELAY_MS,
	generateWithResilience,
	sleep
} from './gemini_client.js';

const API_KEY = process.env.GEMINI_API_KEY;
const PRIMARY_MODEL = process.env.GEMINI_EXTRACT_MODEL || 'gemini-3.5-flash';
const FALLBACK_MODELS = (
	process.env.GEMINI_FALLBACK_MODELS || 'gemini-3.5-flash-lite,gemini-3.6-flash,gemini-3.8-flash'
)
	.split(',')
	.map((s) => s.trim())
	.filter(Boolean);
const MODEL_CHAIN = [PRIMARY_MODEL, ...FALLBACK_MODELS];

const ENABLE_PARAPHRASE = (process.env.ENABLE_PARAPHRASE ?? 'true').toLowerCase() !== 'false';
const CHUNK_CHARS_QUESTIONS = Number(process.env.MD_CHUNK_CHARS || 8000);
const CHUNK_CHARS_KEYS = Number(process.env.MD_KEY_CHUNK_CHARS || 10000);

const BASE_DIR = path.resolve(new URL('.', import.meta.url).pathname);
const OUT_DIR = path.join(BASE_DIR, 'out');
const OUTPUT_CSV = path.join(OUT_DIR, 'draft_soal.csv');

const CSV_HEADERS = [
	'id_soal',
	'subtes',
	'topik_2026',
	'pertanyaan',
	'gambar_url',
	'opsi_a',
	'opsi_b',
	'opsi_c',
	'opsi_d',
	'opsi_e',
	'kunci_jawaban',
	'bobot_tkp_json',
	'pembahasan_dasar'
];

const KEY_MAP_SCHEMA = {
	type: Type.OBJECT,
	properties: {
		kunci_list: {
			type: Type.ARRAY,
			items: {
				type: Type.OBJECT,
				properties: {
					nomor_soal: { type: Type.INTEGER },
					kunci_jawaban: { type: Type.STRING, nullable: true },
					bobot_tkp_json: { type: Type.STRING, nullable: true },
					pembahasan_dasar: { type: Type.STRING, nullable: true }
				},
				required: ['nomor_soal']
			}
		}
	},
	required: ['kunci_list']
};

const EXTRACT_SCHEMA = {
	type: Type.OBJECT,
	properties: {
		soal_list: {
			type: Type.ARRAY,
			items: {
				type: Type.OBJECT,
				properties: {
					nomor_soal: { type: Type.INTEGER },
					status_kelayakan: {
						type: Type.STRING,
						enum: ['layak', 'skip_gambar', 'skip_rumus_rusak', 'skip_tidak_lengkap']
					},
					alasan_skip: { type: Type.STRING, nullable: true },
					subtes: { type: Type.STRING, enum: ['TWK', 'TIU', 'TKP'] },
					topik_2026: { type: Type.STRING },
					pertanyaan: { type: Type.STRING },
					opsi_a: { type: Type.STRING },
					opsi_b: { type: Type.STRING },
					opsi_c: { type: Type.STRING },
					opsi_d: { type: Type.STRING },
					opsi_e: { type: Type.STRING },
					kunci_jawaban: { type: Type.STRING, nullable: true },
					bobot_tkp_json: { type: Type.STRING, nullable: true },
					pembahasan_dasar: { type: Type.STRING, nullable: true }
				},
				required: [
					'nomor_soal',
					'status_kelayakan',
					'subtes',
					'topik_2026',
					'pertanyaan',
					'opsi_a',
					'opsi_b',
					'opsi_c',
					'opsi_d',
					'opsi_e'
				]
			}
		}
	},
	required: ['soal_list']
};

const KEY_EXTRACTOR_INSTRUCTION = `Kamu mengekstrak daftar KUNCI JAWABAN & PEMBAHASAN dari bagian akhir dokumen PDF CPNS hasil konversi Markdown.
ATURAN:
- Ambil pasangan nomor_soal -> kunci_jawaban (A/B/C/D/E untuk TWK/TIU) atau bobot_tkp_json (mis. {"A":3,"B":5,"C":2,"D":4,"E":1} untuk TKP) dan pembahasan_dasar singkat jika ada.
- Jika hanya ada daftar huruf kunci (mis. "1. B  2. D  3. A"), tetap ekstrak semuanya dengan akurat.
- Jangan mengarang kunci yang tidak tertulis di teks.`;

function buildExtractInstruction() {
	const paraphraseRule = ENABLE_PARAPHRASE
		? `4. PENGEMBANGAN SOAL (ISOMORFIK): Rapikan kalimat yang terpotong dan lakukan parafrase ringan pada nama tokoh/instansi/latar cerita agar orisinal dan tidak kaku, TANPA mengubah logika inti, syarat soal, angka hitung yang terikat kunci, ataupun kebenaran kunci jawaban.`
		: `4. PERAPIAN TEKS: Gabungkan kalimat terpotong tanpa mengubah isi soal.`;

	return `Kamu adalah Kurator Ekstraksi Soal SKD CPNS 2026 dari Markdown mentah hasil MarkItDown (sering berasal dari PDF layout 2 kolom per halaman).
ATURAN WAJIB:
1. REKONSTRUKSI LAYOUT 2 KOLOM: Teks dari PDF 2 kolom kadang terpotong atau berpindah baris. Gabungkan kembali pertanyaan dan 5 opsi (A-E) secara utuh berdasarkan nomor_soal.
2. AUTO-SKIP SOAL RUSAK/SUSAH (WAJIB):
   - Jika soal bergantung pada gambar/diagram/figural yang hilang ("perhatikan gambar berikut", matriks figural tanpa gambar) → set status_kelayakan = "skip_gambar".
   - Jika soal mengandung pecahan/akar/pangkat/tabel matematika yang rusak akibat konversi PDF sehingga angkanya tidak bisa dibaca dengan pasti → set status_kelayakan = "skip_rumus_rusak".
   - Jika opsi A-E tidak lengkap atau soal terpotong parah → set status_kelayakan = "skip_tidak_lengkap".
   - Hanya soal yang 100% jelas, lengkap, dan akurat yang diberi status_kelayakan = "layak".
3. GROUND TRUTH KETAT: Hanya isi kunci_jawaban atau bobot_tkp_json jika tertulis di teks soal/bagian ini (jika kunci ada di halaman terakhir, biarkan null — script akan otomatis menggabungkannya dari Pass 1 berdasarkan nomor_soal).
${paraphraseRule}
5. KLASIFIKASI: Tentukan subtes (TWK | TIU | TKP) dan topik_2026 yang ringkas sesuai kisi-kisi CPNS 2026.`;
}

function csvCell(val) {
	if (val === null || val === undefined) return '';
	const str = String(val).replace(/\r?\n/g, ' ').trim();
	if (/[",]/.test(str)) {
		return `"${str.replace(/"/g, '""')}"`;
	}
	return str;
}

function splitQuestionsAndAnswerKey(rawMd) {
	const regex = /\n(?:#+\s*)?(?:\*{0,2})(?:KUNCI\s+JAWABAN|PEMBAHASAN\s+SOAL|JAWABAN\s+DAN\s+PEMBAHASAN|KUNCI\s*&\s*PEMBAHASAN)/i;
	const match = rawMd.match(regex);
	if (match && match.index !== undefined && match.index > rawMd.length * 0.35) {
		return {
			questionSection: rawMd.slice(0, match.index),
			answerKeySection: rawMd.slice(match.index)
		};
	}
	const tailStart = Math.floor(rawMd.length * 0.7);
	return {
		questionSection: rawMd,
		answerKeySection: rawMd.slice(tailStart)
	};
}

function chunkMarkdown(text, maxChars) {
	const paragraphs = text.split(/\n{2,}/);
	const chunks = [];
	let current = '';

	for (const p of paragraphs) {
		if (current.length + p.length + 2 > maxChars && current.length > 0) {
			chunks.push(current);
			current = p;
		} else {
			current = current ? `${current}\n\n${p}` : p;
		}
	}
	if (current.trim()) chunks.push(current);
	return chunks;
}

function loadCheckpoint(cpPath) {
	if (!fs.existsSync(cpPath)) {
		return { keyChunksDone: 0, keyEntries: {}, questionChunksDone: 0, rawItems: [] };
	}
	return JSON.parse(fs.readFileSync(cpPath, 'utf-8'));
}

function saveCheckpoint(cpPath, state) {
	fs.writeFileSync(cpPath, JSON.stringify(state, null, 2), 'utf-8');
}

async function main() {
	if (!API_KEY) {
		console.error('[ERROR] GEMINI_API_KEY belum diset di .env.');
		console.error('        Salin .env.example menjadi .env lalu isi GEMINI_API_KEY.');
		process.exit(1);
	}

	const args = process.argv.slice(2);
	let files = [];
	if (args.length > 0) {
		files = args.map((a) => (path.isAbsolute(a) ? a : path.join(BASE_DIR, a)));
	} else {
		fs.mkdirSync(OUT_DIR, { recursive: true });
		files = fs
			.readdirSync(OUT_DIR)
			.filter((f) => f.endsWith('.md'))
			.sort()
			.map((f) => path.join(OUT_DIR, f));
	}

	if (files.length === 0) {
		console.log('ℹ Belum ada file Markdown di tools/kurator/out/. Jalankan `make pdf-to-md` dulu.');
		process.exit(0);
	}

	const ai = createGeminiClient(API_KEY);
	const extracted = [];
	const counters = { TWK: 100, TIU: 100, TKP: 100 };
	const skipStats = { skip_gambar: 0, skip_rumus_rusak: 0, skip_tidak_lengkap: 0 };
	let missingKeyCount = 0;

	console.log(`ℹ Model utama: ${PRIMARY_MODEL} | Fallback: ${FALLBACK_MODELS.join(', ')}`);
	console.log(`ℹ Pacing Free Tier: jeda ${DEFAULT_DELAY_MS} ms antar batch | Checkpoint otomatis aktif.\n`);

	for (const filePath of files) {
		const baseName = path.basename(filePath);
		const safeName = baseName.replace(/[^a-zA-Z0-9._-]/g, '_');
		const cpPath = path.join(OUT_DIR, `.checkpoint_${safeName}.json`);
		const cp = loadCheckpoint(cpPath);

		const rawMd = fs.readFileSync(filePath, 'utf-8');
		const { questionSection, answerKeySection } = splitQuestionsAndAnswerKey(rawMd);

		// PASS 1: Ekstrak peta kunci jawaban per batch dengan checkpoint
		const keyChunks =
			answerKeySection && answerKeySection.trim().length >= 20
				? chunkMarkdown(answerKeySection, CHUNK_CHARS_KEYS)
				: [];

		console.log(
			`▶ [${baseName}] Pass 1 (Kunci Akhir): ${cp.keyChunksDone}/${keyChunks.length} batch selesai.`
		);

		for (let i = cp.keyChunksDone; i < keyChunks.length; i++) {
			const { response, usedModel } = await generateWithResilience({
				ai,
				models: MODEL_CHAIN,
				label: `Pass1 ${i + 1}/${keyChunks.length}`,
				contents: `Ekstrak semua kunci jawaban & pembahasan (bagian ${i + 1}/${keyChunks.length}):\n\n${keyChunks[i]}`,
				config: {
					systemInstruction: KEY_EXTRACTOR_INSTRUCTION,
					responseMimeType: 'application/json',
					responseSchema: KEY_MAP_SCHEMA,
					temperature: 0.0
				}
			});

			const parsed = JSON.parse(response.text);
			for (const k of parsed.kunci_list ?? []) {
				if (k.nomor_soal) {
					cp.keyEntries[String(k.nomor_soal)] = {
						kunci_jawaban: k.kunci_jawaban ?? null,
						bobot_tkp_json: k.bobot_tkp_json ?? null,
						pembahasan_dasar: k.pembahasan_dasar ?? null
					};
				}
			}
			cp.keyChunksDone = i + 1;
			saveCheckpoint(cpPath, cp);
			console.log(
				`  ✓ Pass 1 batch ${i + 1}/${keyChunks.length} (${usedModel}) — total kunci terkumpul: ${Object.keys(cp.keyEntries).length}`
			);

			if (i < keyChunks.length - 1) await sleep(DEFAULT_DELAY_MS);
		}

		// PASS 2: Ekstrak & saring soal per batch ramping dengan checkpoint
		const qChunks = chunkMarkdown(questionSection, CHUNK_CHARS_QUESTIONS);
		console.log(
			`▶ [${baseName}] Pass 2 (Soal): ${cp.questionChunksDone}/${qChunks.length} batch selesai (parafrase=${ENABLE_PARAPHRASE}).`
		);

		for (let i = cp.questionChunksDone; i < qChunks.length; i++) {
			if (i > 0 || keyChunks.length > 0) await sleep(DEFAULT_DELAY_MS);

			const { response, usedModel } = await generateWithResilience({
				ai,
				models: MODEL_CHAIN,
				label: `Pass2 ${i + 1}/${qChunks.length}`,
				contents: `Ekstrak soal SKD CPNS dari teks Markdown berikut (bagian ${i + 1}/${qChunks.length}):\n\n${qChunks[i]}`,
				config: {
					systemInstruction: buildExtractInstruction(),
					responseMimeType: 'application/json',
					responseSchema: EXTRACT_SCHEMA,
					temperature: ENABLE_PARAPHRASE ? 0.25 : 0.1
				}
			});

			const parsed = JSON.parse(response.text);
			const batchItems = parsed.soal_list ?? [];
			cp.rawItems.push(...batchItems);
			cp.questionChunksDone = i + 1;
			saveCheckpoint(cpPath, cp);
			console.log(
				`  ✓ Pass 2 batch ${i + 1}/${qChunks.length} (${usedModel}) — +${batchItems.length} item (total: ${cp.rawItems.length})`
			);
		}

		// Gabungkan hasil Pass 2 + Pass 1 untuk file ini
		for (const item of cp.rawItems) {
			if (item.status_kelayakan !== 'layak') {
				skipStats[item.status_kelayakan] = (skipStats[item.status_kelayakan] ?? 0) + 1;
				continue;
			}

			counters[item.subtes] = (counters[item.subtes] ?? 100) + 1;
			const id_soal = `${item.subtes}-${String(counters[item.subtes]).padStart(3, '0')}`;

			const fromTail = cp.keyEntries[String(item.nomor_soal)];
			const isTkp = item.subtes === 'TKP';
			const finalKunci = isTkp ? '' : (item.kunci_jawaban || fromTail?.kunci_jawaban || '');
			const finalBobot = isTkp ? (item.bobot_tkp_json || fromTail?.bobot_tkp_json || '') : '';
			const finalPembahasan = item.pembahasan_dasar || fromTail?.pembahasan_dasar || '';

			if ((isTkp && !finalBobot) || (!isTkp && !finalKunci)) {
				missingKeyCount++;
			}

			extracted.push({
				id_soal,
				subtes: item.subtes,
				topik_2026: item.topik_2026,
				pertanyaan: item.pertanyaan,
				gambar_url: '',
				opsi_a: item.opsi_a,
				opsi_b: item.opsi_b,
				opsi_c: item.opsi_c,
				opsi_d: item.opsi_d,
				opsi_e: item.opsi_e,
				kunci_jawaban: finalKunci,
				bobot_tkp_json: finalBobot,
				pembahasan_dasar: finalPembahasan
			});
		}
	}

	const lines = [
		CSV_HEADERS.join(','),
		...extracted.map((row) => CSV_HEADERS.map((h) => csvCell(row[h])).join(','))
	];

	fs.mkdirSync(OUT_DIR, { recursive: true });
	fs.writeFileSync(OUTPUT_CSV, lines.join('\n') + '\n', 'utf-8');

	const totalSkipped = skipStats.skip_gambar + skipStats.skip_rumus_rusak + skipStats.skip_tidak_lengkap;
	console.log(`\n[OK] Berhasil mengekstrak ${extracted.length} soal LAYAK ke tools/kurator/out/draft_soal.csv`);
	if (totalSkipped > 0) {
		console.log(
			`[SKIP] Otomatis melewati ${totalSkipped} soal bermasalah ` +
				`(gambar: ${skipStats.skip_gambar}, rumus/pecahan rusak: ${skipStats.skip_rumus_rusak}, tidak lengkap: ${skipStats.skip_tidak_lengkap})`
		);
	}
	if (missingKeyCount > 0) {
		console.warn(`[WARN] ${missingKeyCount} soal belum memiliki kunci_jawaban/bobot_tkp_json — cek sebelum menjalankan 'make curate'.`);
	}
	console.log('Langkah berikutnya: review out/draft_soal.csv, gabungkan ke data/bank_soal_mentah.csv, lalu jalankan `make curate`.');
}

main().catch((err) => {
	console.error('\n[ERROR] Proses terhenti. Tenang, progres batch terakhir sudah tersimpan di checkpoint!');
	console.error('        Jalankan ulang `make md-to-csv` nanti untuk melanjutkan otomatis dari batch terakhir.');
	console.error(err);
	process.exit(1);
});
