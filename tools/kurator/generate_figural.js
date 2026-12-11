#!/usr/bin/env node
/**
 * Generator Soal TIU Figural CPNS 2026 (Matriks 3x3, Serial Gambar, Analogi Gambar)
 * Menghasilkan:
 *   1. SVG soal & 5 SVG opsi (A-E) di app/static/images/figural/
 *   2. File CSV siap kurasi di tools/kurator/data/bank_soal_figural.csv
 *
 * 100% lokal, 0 token, bebas hak cipta, & langsung kompatibel dengan Cloudflare Static Assets.
 */

import fs from 'node:fs';
import path from 'node:path';

const BASE_DIR = path.resolve(new URL('.', import.meta.url).pathname);
const FIGURAL_DIR = path.resolve(BASE_DIR, '../../app/static/images/figural');
const OUT_CSV = path.join(BASE_DIR, 'data/bank_soal_figural.csv');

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

function csvCell(val) {
	if (val === null || val === undefined) return '';
	const str = String(val).replace(/\r?\n/g, ' ').trim();
	if (/[",]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
	return str;
}

/**
 * Render satu sel figural di koordinat pusat (cx, cy) dengan ukuran sel 100x100.
 * @param {{ shape: 'circle'|'square'|'triangle'|'diamond', dots: number, dir: 0|90|180|270, filled?: boolean, color?: string }} spec
 */
function renderCellContent(cx, cy, spec) {
	const color = spec.color || '#38bdf8';
	const fillAttr = spec.filled ? color : 'none';
	const dotColor = spec.filled ? '#0f172a' : color;
	const parts = [];

	if (spec.shape === 'circle') {
		parts.push(`<circle cx="${cx}" cy="${cy}" r="22" stroke="${color}" stroke-width="3" fill="${fillAttr}"/>`);
	} else if (spec.shape === 'square') {
		parts.push(`<rect x="${cx - 20}" y="${cy - 20}" width="40" height="40" rx="4" stroke="${color}" stroke-width="3" fill="${fillAttr}"/>`);
	} else if (spec.shape === 'triangle') {
		parts.push(`<polygon points="${cx},${cy - 22} ${cx - 22},${cy + 18} ${cx + 22},${cy + 18}" stroke="${color}" stroke-width="3" fill="${fillAttr}"/>`);
	} else if (spec.shape === 'diamond') {
		parts.push(`<polygon points="${cx},${cy - 24} ${cx + 22},${cy} ${cx},${cy + 24} ${cx - 22},${cy}" stroke="${color}" stroke-width="3" fill="${fillAttr}"/>`);
	}

	// Dots inside shape
	const dy = spec.shape === 'triangle' ? cy + 5 : cy;
	if (spec.dots === 1) {
		parts.push(`<circle cx="${cx}" cy="${dy}" r="3.5" fill="${dotColor}"/>`);
	} else if (spec.dots === 2) {
		parts.push(`<circle cx="${cx - 7}" cy="${dy}" r="3.5" fill="${dotColor}"/>`);
		parts.push(`<circle cx="${cx + 7}" cy="${dy}" r="3.5" fill="${dotColor}"/>`);
	} else if (spec.dots === 3) {
		parts.push(`<circle cx="${cx}" cy="${dy - 7}" r="3.2" fill="${dotColor}"/>`);
		parts.push(`<circle cx="${cx - 7}" cy="${dy + 5}" r="3.2" fill="${dotColor}"/>`);
		parts.push(`<circle cx="${cx + 7}" cy="${dy + 5}" r="3.2" fill="${dotColor}"/>`);
	}

	// Yellow direction arrow outside shape (0=Atas, 90=Kanan, 180=Bawah, 270=Kiri)
	if (spec.dir !== undefined && spec.dir !== null) {
		const arrowMap = {
			0: `<path d="M${cx} ${cy - 30} L${cx} ${cy - 40} M${cx - 5} ${cy - 35} L${cx} ${cy - 40} L${cx + 5} ${cy - 35}" stroke="#facc15" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
			90: `<path d="M${cx + 30} ${cy} L${cx + 40} ${cy} M${cx + 35} ${cy - 5} L${cx + 40} ${cy} L${cx + 35} ${cy + 5}" stroke="#facc15" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
			180: `<path d="M${cx} ${cy + 30} L${cx} ${cy + 40} M${cx - 5} ${cy + 35} L${cx} ${cy + 40} L${cx + 5} ${cy + 35}" stroke="#facc15" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
			270: `<path d="M${cx - 30} ${cy} L${cx - 40} ${cy} M${cx - 35} ${cy - 5} L${cx - 40} ${cy} L${cx - 35} ${cy + 5}" stroke="#facc15" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`
		};
		parts.push(arrowMap[spec.dir]);
	}

	return parts.join('\n  ');
}

function renderSingleOptionSvg(spec) {
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none">
  <rect width="120" height="120" rx="14" fill="#0f172a"/>
  <rect x="10" y="10" width="100" height="100" rx="10" fill="#1e293b" stroke="#334155" stroke-width="2"/>
  ${renderCellContent(60, 60, spec)}
</svg>\n`;
}

function renderMatrixQuestionSvg(cells) {
	const coords = [
		[70, 70], [180, 70], [290, 70],
		[70, 180], [180, 180], [290, 180],
		[70, 290], [180, 290]
	];
	const cellRects = [];
	for (let r = 0; r < 3; r++) {
		for (let c = 0; c < 3; c++) {
			const x = 20 + c * 110;
			const y = 20 + r * 110;
			const isQ = r === 2 && c === 2;
			cellRects.push(
				isQ
					? `<rect x="${x}" y="${y}" width="100" height="100" rx="8" fill="#0c4a6e" stroke="#22d3ee" stroke-width="2" stroke-dasharray="6 4"/>`
					: `<rect x="${x}" y="${y}" width="100" height="100" rx="8" fill="#1e293b" stroke="#334155" stroke-width="2"/>`
			);
		}
	}
	const contents = cells.map((spec, idx) => renderCellContent(coords[idx][0], coords[idx][1], spec));
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360" fill="none">
  <rect width="360" height="360" rx="16" fill="#0f172a"/>
  ${cellRects.join('\n  ')}
  ${contents.join('\n  ')}
  <text x="290" y="304" text-anchor="middle" fill="#22d3ee" font-family="system-ui, sans-serif" font-size="42" font-weight="700">?</text>
</svg>\n`;
}

function renderSerialQuestionSvg(steps) {
	const boxes = [0, 1, 2, 3, 4].map((i) => {
		const x = 18 + i * 108;
		const isQ = i === 4;
		return isQ
			? `<rect x="${x}" y="20" width="96" height="100" rx="8" fill="#0c4a6e" stroke="#22d3ee" stroke-width="2" stroke-dasharray="6 4"/>`
			: `<rect x="${x}" y="20" width="96" height="100" rx="8" fill="#1e293b" stroke="#334155" stroke-width="2"/>`;
	});
	const arrows = [0, 1, 2, 3].map((i) => {
		const ax = 117 + i * 108;
		return `<path d="M${ax} 70 L${ax + 7} 70" stroke="#64748b" stroke-width="2" stroke-linecap="round"/>`;
	});
	const contents = steps.map((spec, i) => renderCellContent(66 + i * 108, 70, spec));
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 564 140" fill="none">
  <rect width="564" height="140" rx="16" fill="#0f172a"/>
  ${boxes.join('\n  ')}
  ${arrows.join('\n  ')}
  ${contents.join('\n  ')}
  <text x="498" y="84" text-anchor="middle" fill="#22d3ee" font-family="system-ui, sans-serif" font-size="38" font-weight="700">?</text>
</svg>\n`;
}

function renderAnalogyQuestionSvg(a, b, c) {
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 140" fill="none">
  <rect width="500" height="140" rx="16" fill="#0f172a"/>
  <rect x="16" y="20" width="96" height="100" rx="8" fill="#1e293b" stroke="#334155" stroke-width="2"/>
  <rect x="128" y="20" width="96" height="100" rx="8" fill="#1e293b" stroke="#334155" stroke-width="2"/>
  <rect x="276" y="20" width="96" height="100" rx="8" fill="#1e293b" stroke="#334155" stroke-width="2"/>
  <rect x="388" y="20" width="96" height="100" rx="8" fill="#0c4a6e" stroke="#22d3ee" stroke-width="2" stroke-dasharray="6 4"/>
  <text x="250" y="78" text-anchor="middle" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="24" font-weight="700">::</text>
  <path d="M114 70 L124 70" stroke="#facc15" stroke-width="2.5"/>
  <path d="M374 70 L384 70" stroke="#facc15" stroke-width="2.5"/>
  ${renderCellContent(64, 70, a)}
  ${renderCellContent(176, 70, b)}
  ${renderCellContent(324, 70, c)}
  <text x="436" y="84" text-anchor="middle" fill="#22d3ee" font-family="system-ui, sans-serif" font-size="38" font-weight="700">?</text>
</svg>\n`;
}

const QUESTIONS = [
	// 1-6: Penalaran Matriks 3x3
	{
		id: 'TIU-FIG-01',
		topik: 'Penalaran Matriks 3x3',
		pertanyaan: 'Perhatikan matriks gambar 3x3 berikut. Tentukan gambar yang paling tepat untuk mengisi kotak bertanda tanya (?) di pojok kanan bawah.',
		type: 'matrix',
		cells: [
			{ shape: 'circle', dots: 1, dir: 0, filled: false, color: '#38bdf8' },
			{ shape: 'circle', dots: 2, dir: 90, filled: false, color: '#38bdf8' },
			{ shape: 'circle', dots: 3, dir: 180, filled: false, color: '#38bdf8' },
			{ shape: 'square', dots: 1, dir: 90, filled: false, color: '#a78bfa' },
			{ shape: 'square', dots: 2, dir: 180, filled: false, color: '#a78bfa' },
			{ shape: 'square', dots: 3, dir: 270, filled: false, color: '#a78bfa' },
			{ shape: 'triangle', dots: 1, dir: 180, filled: false, color: '#34d399' },
			{ shape: 'triangle', dots: 2, dir: 270, filled: false, color: '#34d399' }
		],
		options: [
			{ shape: 'triangle', dots: 3, dir: 0, filled: false, color: '#34d399' }, // Kunci A
			{ shape: 'triangle', dots: 3, dir: 90, filled: false, color: '#34d399' },
			{ shape: 'triangle', dots: 2, dir: 0, filled: false, color: '#34d399' },
			{ shape: 'square', dots: 3, dir: 0, filled: false, color: '#34d399' },
			{ shape: 'triangle', dots: 3, dir: 180, filled: true, color: '#34d399' }
		],
		kunci: 'A',
		pembahasan: 'Baris 3 memakai bangun Segitiga (outline), jumlah titik bertambah 1-2-3, dan panah kuning berotasi +90° searah jarum jam (Bawah → Kiri → Atas).'
	},
	{
		id: 'TIU-FIG-02',
		topik: 'Penalaran Matriks 3x3',
		pertanyaan: 'Amati pola perubahan bentuk, jumlah titik, isi bangun, dan arah panah pada matriks 3x3 berikut. Manakah gambar yang tepat menggantikan tanda tanya (?)?',
		type: 'matrix',
		cells: [
			{ shape: 'square', dots: 3, dir: 0, filled: false, color: '#38bdf8' },
			{ shape: 'square', dots: 2, dir: 270, filled: true, color: '#38bdf8' },
			{ shape: 'square', dots: 1, dir: 180, filled: false, color: '#38bdf8' },
			{ shape: 'diamond', dots: 3, dir: 90, filled: false, color: '#f472b6' },
			{ shape: 'diamond', dots: 2, dir: 0, filled: true, color: '#f472b6' },
			{ shape: 'diamond', dots: 1, dir: 270, filled: false, color: '#f472b6' },
			{ shape: 'circle', dots: 3, dir: 180, filled: false, color: '#34d399' },
			{ shape: 'circle', dots: 2, dir: 90, filled: true, color: '#34d399' }
		],
		options: [
			{ shape: 'circle', dots: 1, dir: 0, filled: true, color: '#34d399' },
			{ shape: 'circle', dots: 1, dir: 0, filled: false, color: '#34d399' }, // Kunci B
			{ shape: 'circle', dots: 2, dir: 0, filled: false, color: '#34d399' },
			{ shape: 'circle', dots: 1, dir: 180, filled: false, color: '#34d399' },
			{ shape: 'diamond', dots: 1, dir: 0, filled: false, color: '#34d399' }
		],
		kunci: 'B',
		pembahasan: 'Pada tiap baris: titik berkurang (3-2-1), isi berselang-seling (outline-solid-outline), dan panah berotasi 90° berlawanan jarum jam (Bawah → Kanan → Atas).'
	},
	{
		id: 'TIU-FIG-03',
		topik: 'Penalaran Matriks 3x3',
		pertanyaan: 'Setiap kolom dan baris pada matriks 3x3 berikut mengikuti aturan distribusi bangun dan rotasi. Gambar manakah yang melengkapi kotak (?)?',
		type: 'matrix',
		cells: [
			{ shape: 'circle', dots: 1, dir: 0, filled: false, color: '#38bdf8' },
			{ shape: 'square', dots: 2, dir: 90, filled: false, color: '#38bdf8' },
			{ shape: 'diamond', dots: 3, dir: 180, filled: false, color: '#38bdf8' },
			{ shape: 'square', dots: 2, dir: 90, filled: true, color: '#a78bfa' },
			{ shape: 'diamond', dots: 3, dir: 180, filled: true, color: '#a78bfa' },
			{ shape: 'circle', dots: 1, dir: 270, filled: true, color: '#a78bfa' },
			{ shape: 'diamond', dots: 3, dir: 180, filled: false, color: '#34d399' },
			{ shape: 'circle', dots: 1, dir: 270, filled: false, color: '#34d399' }
		],
		options: [
			{ shape: 'square', dots: 2, dir: 270, filled: false, color: '#34d399' },
			{ shape: 'square', dots: 3, dir: 0, filled: false, color: '#34d399' },
			{ shape: 'square', dots: 2, dir: 0, filled: false, color: '#34d399' }, // Kunci C
			{ shape: 'square', dots: 2, dir: 0, filled: true, color: '#34d399' },
			{ shape: 'diamond', dots: 2, dir: 0, filled: false, color: '#34d399' }
		],
		kunci: 'C',
		pembahasan: 'Aturan Latin Square: tiap baris memiliki {Lingkaran-1, Persegi-2, Belah Ketupat-3}, baris 3 berpola outline, dan panah bergeser +90° (Bawah → Kiri → Atas).'
	},
	{
		id: 'TIU-FIG-04',
		topik: 'Penalaran Matriks 3x3',
		pertanyaan: 'Perhatikan matriks gambar 3x3 berikut. Tentukan gambar yang tepat untuk mengisi kotak kosong (?)!',
		type: 'matrix',
		cells: [
			{ shape: 'triangle', dots: 1, dir: 0, filled: true, color: '#38bdf8' },
			{ shape: 'triangle', dots: 2, dir: 180, filled: false, color: '#38bdf8' },
			{ shape: 'triangle', dots: 3, dir: 0, filled: true, color: '#38bdf8' },
			{ shape: 'diamond', dots: 1, dir: 90, filled: true, color: '#f472b6' },
			{ shape: 'diamond', dots: 2, dir: 270, filled: false, color: '#f472b6' },
			{ shape: 'diamond', dots: 3, dir: 90, filled: true, color: '#f472b6' },
			{ shape: 'square', dots: 1, dir: 180, filled: true, color: '#34d399' },
			{ shape: 'square', dots: 2, dir: 0, filled: false, color: '#34d399' }
		],
		options: [
			{ shape: 'square', dots: 3, dir: 0, filled: true, color: '#34d399' },
			{ shape: 'square', dots: 3, dir: 180, filled: false, color: '#34d399' },
			{ shape: 'square', dots: 2, dir: 180, filled: true, color: '#34d399' },
			{ shape: 'square', dots: 3, dir: 180, filled: true, color: '#34d399' }, // Kunci D
			{ shape: 'triangle', dots: 3, dir: 180, filled: true, color: '#34d399' }
		],
		kunci: 'D',
		pembahasan: 'Pada baris 3: bangun Persegi, titik 1-2-3, isi solid-outline-solid, dan panah bolak-balik 180° (Bawah → Atas → Bawah).'
	},
	{
		id: 'TIU-FIG-05',
		topik: 'Penalaran Matriks 3x3',
		pertanyaan: 'Identifikasi hubungan antar-elemen pada matriks 3x3 berikut, lalu pilih gambar yang paling tepat mengisi tanda tanya (?)!',
		type: 'matrix',
		cells: [
			{ shape: 'diamond', dots: 2, dir: 270, filled: false, color: '#38bdf8' },
			{ shape: 'diamond', dots: 2, dir: 0, filled: false, color: '#38bdf8' },
			{ shape: 'diamond', dots: 2, dir: 90, filled: true, color: '#38bdf8' },
			{ shape: 'circle', dots: 1, dir: 0, filled: false, color: '#a78bfa' },
			{ shape: 'circle', dots: 1, dir: 90, filled: false, color: '#a78bfa' },
			{ shape: 'circle', dots: 1, dir: 180, filled: true, color: '#a78bfa' },
			{ shape: 'triangle', dots: 3, dir: 90, filled: false, color: '#34d399' },
			{ shape: 'triangle', dots: 3, dir: 180, filled: false, color: '#34d399' }
		],
		options: [
			{ shape: 'triangle', dots: 3, dir: 270, filled: false, color: '#34d399' },
			{ shape: 'triangle', dots: 2, dir: 270, filled: true, color: '#34d399' },
			{ shape: 'triangle', dots: 3, dir: 0, filled: true, color: '#34d399' },
			{ shape: 'circle', dots: 3, dir: 270, filled: true, color: '#34d399' },
			{ shape: 'triangle', dots: 3, dir: 270, filled: true, color: '#34d399' } // Kunci E
		],
		kunci: 'E',
		pembahasan: 'Jumlah titik tetap per baris (baris 3 = 3 titik), kolom 3 selalu solid, dan panah berotasi +90° searah jarum jam (Kanan → Bawah → Kiri).'
	},
	{
		id: 'TIU-FIG-06',
		topik: 'Penalaran Matriks 3x3',
		pertanyaan: 'Tentukan gambar yang paling tepat untuk melengkapi bagian (?) pada matriks 3x3 berikut.',
		type: 'matrix',
		cells: [
			{ shape: 'circle', dots: 1, dir: 0, filled: false, color: '#38bdf8' },
			{ shape: 'triangle', dots: 2, dir: 90, filled: false, color: '#38bdf8' },
			{ shape: 'square', dots: 3, dir: 180, filled: false, color: '#38bdf8' },
			{ shape: 'circle', dots: 1, dir: 90, filled: true, color: '#f472b6' },
			{ shape: 'triangle', dots: 2, dir: 180, filled: true, color: '#f472b6' },
			{ shape: 'square', dots: 3, dir: 270, filled: true, color: '#f472b6' },
			{ shape: 'circle', dots: 1, dir: 180, filled: false, color: '#34d399' },
			{ shape: 'triangle', dots: 2, dir: 270, filled: false, color: '#34d399' }
		],
		options: [
			{ shape: 'square', dots: 3, dir: 0, filled: false, color: '#34d399' }, // Kunci A
			{ shape: 'square', dots: 3, dir: 90, filled: false, color: '#34d399' },
			{ shape: 'square', dots: 2, dir: 0, filled: false, color: '#34d399' },
			{ shape: 'square', dots: 3, dir: 0, filled: true, color: '#34d399' },
			{ shape: 'triangle', dots: 3, dir: 0, filled: false, color: '#34d399' }
		],
		kunci: 'A',
		pembahasan: 'Kolom 3 selalu Persegi dengan 3 titik. Baris 3 berpola outline, dan arah panah berotasi +90° (Bawah → Kiri → Atas).'
	},
	// 7-10: Serial Gambar
	{
		id: 'TIU-FIG-07',
		topik: 'Serial Gambar',
		pertanyaan: 'Perhatikan deret perubahan gambar dari kiri ke kanan berikut. Gambar manakah yang tepat untuk mengisi kotak ke-5 (?)?',
		type: 'serial',
		steps: [
			{ shape: 'square', dots: 1, dir: 0, filled: false, color: '#38bdf8' },
			{ shape: 'square', dots: 2, dir: 90, filled: true, color: '#38bdf8' },
			{ shape: 'square', dots: 3, dir: 180, filled: false, color: '#38bdf8' },
			{ shape: 'square', dots: 1, dir: 270, filled: true, color: '#38bdf8' }
		],
		options: [
			{ shape: 'square', dots: 2, dir: 0, filled: true, color: '#38bdf8' },
			{ shape: 'square', dots: 2, dir: 0, filled: false, color: '#38bdf8' }, // Kunci B
			{ shape: 'square', dots: 3, dir: 0, filled: false, color: '#38bdf8' },
			{ shape: 'square', dots: 2, dir: 90, filled: false, color: '#38bdf8' },
			{ shape: 'circle', dots: 2, dir: 0, filled: false, color: '#38bdf8' }
		],
		kunci: 'B',
		pembahasan: 'Panah berotasi +90° searah jarum jam (Atas→Kanan→Bawah→Kiri→Atas), isi berselang-seling (outline→solid→outline→solid→outline), dan jumlah titik berulang 1-2-3-1-2.'
	},
	{
		id: 'TIU-FIG-08',
		topik: 'Serial Gambar',
		pertanyaan: 'Amati urutan perubahan bangun, titik, dan panah berikut. Pilihlah gambar ke-5 yang melanjutkan pola secara konsisten.',
		type: 'serial',
		steps: [
			{ shape: 'circle', dots: 3, dir: 0, filled: false, color: '#a78bfa' },
			{ shape: 'triangle', dots: 2, dir: 270, filled: false, color: '#a78bfa' },
			{ shape: 'square', dots: 1, dir: 180, filled: false, color: '#a78bfa' },
			{ shape: 'circle', dots: 3, dir: 90, filled: false, color: '#a78bfa' }
		],
		options: [
			{ shape: 'triangle', dots: 2, dir: 90, filled: false, color: '#a78bfa' },
			{ shape: 'triangle', dots: 1, dir: 0, filled: false, color: '#a78bfa' },
			{ shape: 'triangle', dots: 2, dir: 0, filled: false, color: '#a78bfa' }, // Kunci C
			{ shape: 'square', dots: 2, dir: 0, filled: false, color: '#a78bfa' },
			{ shape: 'triangle', dots: 2, dir: 0, filled: true, color: '#a78bfa' }
		],
		kunci: 'C',
		pembahasan: 'Bangun berulang siklus 3 (Lingkaran-Segitiga-Persegi → Segitiga), titik berulang 3-2-1-3-2, dan panah berputar 90° berlawanan jarum jam (Kanan → Atas).'
	},
	{
		id: 'TIU-FIG-09',
		topik: 'Serial Gambar',
		pertanyaan: 'Tentukan gambar kelima (?) yang tepat berdasarkan pola serial gambar berikut.',
		type: 'serial',
		steps: [
			{ shape: 'diamond', dots: 1, dir: 180, filled: true, color: '#34d399' },
			{ shape: 'diamond', dots: 2, dir: 270, filled: true, color: '#34d399' },
			{ shape: 'diamond', dots: 3, dir: 0, filled: false, color: '#34d399' },
			{ shape: 'diamond', dots: 2, dir: 90, filled: false, color: '#34d399' }
		],
		options: [
			{ shape: 'diamond', dots: 1, dir: 180, filled: false, color: '#34d399' },
			{ shape: 'diamond', dots: 3, dir: 180, filled: true, color: '#34d399' },
			{ shape: 'diamond', dots: 1, dir: 270, filled: true, color: '#34d399' },
			{ shape: 'diamond', dots: 1, dir: 180, filled: true, color: '#34d399' }, // Kunci D
			{ shape: 'square', dots: 1, dir: 180, filled: true, color: '#34d399' }
		],
		kunci: 'D',
		pembahasan: 'Titik bergerak naik-turun (1-2-3-2-1), isi berpasangan 2-2 (solid-solid-outline-outline-solid), dan panah berputar +90° searah jarum jam (Kanan → Bawah).'
	},
	{
		id: 'TIU-FIG-10',
		topik: 'Serial Gambar',
		pertanyaan: 'Lanjutkan seri gambar berikut dengan memilih opsi A–E yang paling tepat untuk kotak (?).',
		type: 'serial',
		steps: [
			{ shape: 'triangle', dots: 1, dir: 90, filled: false, color: '#f472b6' },
			{ shape: 'square', dots: 1, dir: 180, filled: true, color: '#f472b6' },
			{ shape: 'diamond', dots: 2, dir: 270, filled: false, color: '#f472b6' },
			{ shape: 'circle', dots: 2, dir: 0, filled: true, color: '#f472b6' }
		],
		options: [
			{ shape: 'triangle', dots: 3, dir: 90, filled: true, color: '#f472b6' },
			{ shape: 'triangle', dots: 2, dir: 90, filled: false, color: '#f472b6' },
			{ shape: 'triangle', dots: 3, dir: 180, filled: false, color: '#f472b6' },
			{ shape: 'square', dots: 3, dir: 90, filled: false, color: '#f472b6' },
			{ shape: 'triangle', dots: 3, dir: 90, filled: false, color: '#f472b6' } // Kunci E
		],
		kunci: 'E',
		pembahasan: 'Bangun siklus 4 (Segitiga-Persegi-Belah Ketupat-Lingkaran → kembali Segitiga), jumlah titik naik berpasangan (1,1,2,2 → 3), isi selang-seling (outline), panah +90° (Atas → Kanan).'
	},
	// 11-12: Analogi Gambar
	{
		id: 'TIU-FIG-11',
		topik: 'Analogi Gambar',
		pertanyaan: 'Perhatikan hubungan pasangan gambar kiri, lalu terapkan transformasi yang sama pada gambar kanan untuk mengisi tanda tanya (?).',
		type: 'analogy',
		a: { shape: 'triangle', dots: 1, dir: 0, filled: false, color: '#38bdf8' },
		b: { shape: 'triangle', dots: 2, dir: 180, filled: true, color: '#38bdf8' },
		c: { shape: 'square', dots: 2, dir: 90, filled: false, color: '#38bdf8' },
		options: [
			{ shape: 'square', dots: 3, dir: 270, filled: true, color: '#38bdf8' }, // Kunci A
			{ shape: 'square', dots: 3, dir: 270, filled: false, color: '#38bdf8' },
			{ shape: 'square', dots: 2, dir: 270, filled: true, color: '#38bdf8' },
			{ shape: 'square', dots: 3, dir: 180, filled: true, color: '#38bdf8' },
			{ shape: 'triangle', dots: 3, dir: 270, filled: true, color: '#38bdf8' }
		],
		kunci: 'A',
		pembahasan: 'Aturan transformasi: bangun tetap, jumlah titik +1 (2→3), isi berubah outline → solid, dan panah berbalik 180° (Kanan → Kiri).'
	},
	{
		id: 'TIU-FIG-12',
		topik: 'Analogi Gambar',
		pertanyaan: 'Carilah gambar pengganti (?) yang memiliki hubungan analogi yang sama seperti pasangan gambar di sebelah kiri.',
		type: 'analogy',
		a: { shape: 'diamond', dots: 3, dir: 270, filled: true, color: '#34d399' },
		b: { shape: 'diamond', dots: 1, dir: 0, filled: false, color: '#34d399' },
		c: { shape: 'circle', dots: 3, dir: 90, filled: true, color: '#34d399' },
		options: [
			{ shape: 'circle', dots: 1, dir: 180, filled: true, color: '#34d399' },
			{ shape: 'circle', dots: 1, dir: 180, filled: false, color: '#34d399' }, // Kunci B
			{ shape: 'circle', dots: 2, dir: 180, filled: false, color: '#34d399' },
			{ shape: 'circle', dots: 1, dir: 0, filled: false, color: '#34d399' },
			{ shape: 'diamond', dots: 1, dir: 180, filled: false, color: '#34d399' }
		],
		kunci: 'B',
		pembahasan: 'Aturan transformasi: bangun tetap, titik 3 → 1, isi solid → outline, dan panah berotasi +90° searah jarum jam (Kanan → Bawah).'
	}
];

function main() {
	fs.mkdirSync(FIGURAL_DIR, { recursive: true });
	fs.mkdirSync(path.dirname(OUT_CSV), { recursive: true });

	const rows = [];
	const optLetters = ['a', 'b', 'c', 'd', 'e'];

	for (const q of QUESTIONS) {
		const slug = q.id.toLowerCase().replace(/-/g, '_');
		const qFilename = `${slug}_q.svg`;
		const qPath = path.join(FIGURAL_DIR, qFilename);

		let qSvg = '';
		if (q.type === 'matrix') qSvg = renderMatrixQuestionSvg(q.cells);
		else if (q.type === 'serial') qSvg = renderSerialQuestionSvg(q.steps);
		else if (q.type === 'analogy') qSvg = renderAnalogyQuestionSvg(q.a, q.b, q.c);

		fs.writeFileSync(qPath, qSvg, 'utf-8');

		const optUrls = {};
		q.options.forEach((optSpec, idx) => {
			const letter = optLetters[idx];
			const optFile = `${slug}_${letter}.svg`;
			fs.writeFileSync(path.join(FIGURAL_DIR, optFile), renderSingleOptionSvg(optSpec), 'utf-8');
			optUrls[`opsi_${letter}`] = `/images/figural/${optFile}`;
		});

		rows.push({
			id_soal: q.id,
			subtes: 'TIU',
			topik_2026: q.topik,
			pertanyaan: q.pertanyaan,
			gambar_url: `/images/figural/${qFilename}`,
			...optUrls,
			kunci_jawaban: q.kunci,
			bobot_tkp_json: '',
			pembahasan_dasar: q.pembahasan
		});
	}

	const lines = [
		CSV_HEADERS.join(','),
		...rows.map((r) => CSV_HEADERS.map((h) => csvCell(r[h])).join(','))
	];
	fs.writeFileSync(OUT_CSV, lines.join('\n') + '\n', 'utf-8');

	console.log(`[OK] Berhasil men-generate ${rows.length} soal TIU Figural SVG + 60 SVG opsi A-E ke app/static/images/figural/`);
	console.log(`[OK] CSV siap kurasi tersimpan di: tools/kurator/data/bank_soal_figural.csv`);
}

main();
