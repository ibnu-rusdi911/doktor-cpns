import type {
	ClientSoal,
	DisplayOption,
	DistractorType,
	OptionKey,
	SoalRow,
	XRayData
} from '$lib/types/skd';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

export function shuffleArray<T>(arr: T[]): T[] {
	const copy = [...arr];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
}

function getOptionText(soal: SoalRow, key: OptionKey): string {
	switch (key) {
		case 'A':
			return soal.opsi_a;
		case 'B':
			return soal.opsi_b;
		case 'C':
			return soal.opsi_c;
		case 'D':
			return soal.opsi_d;
		case 'E':
			return soal.opsi_e;
	}
}

/**
 * Memisahkan teks dan gambar opsional pada opsi A-E.
 * Mendukung format markdown `![alt](/images/...)` atau path langsung `/images/...svg`.
 */
export function parseOptionContent(raw: string): { text: string; imageUrl: string | null } {
	const trimmed = (raw ?? '').trim();
	const mdMatch = trimmed.match(/^!\[([^\]]*)\]\((\/images\/[^)\s]+)\)\s*(.*)$/);
	if (mdMatch) {
		const caption = (mdMatch[3] || mdMatch[1] || '').trim();
		return { text: caption, imageUrl: mdMatch[2] };
	}
	if (/^\/images\/[^\s]+\.(svg|png|webp|jpg|jpeg)$/i.test(trimmed)) {
		return { text: '', imageUrl: trimmed };
	}
	return { text: raw, imageUrl: null };
}

/**
 * Mengacak posisi opsi A-E (Option Shuffling CAT BKN) sambil menyimpan pemetaan
 * dari huruf tampil -> huruf asli di DB agar X-Ray & kunci tetap 100% akurat.
 */
export function buildShuffledClientSoal(
	soal: SoalRow,
	existingMap?: Record<OptionKey, OptionKey>
): ClientSoal {
	const optionMap: Record<OptionKey, OptionKey> =
		existingMap ??
		(() => {
			const shuffledOriginals = shuffleArray(OPTION_KEYS);
			const map = {} as Record<OptionKey, OptionKey>;
			OPTION_KEYS.forEach((displayKey, idx) => {
				map[displayKey] = shuffledOriginals[idx];
			});
			return map;
		})();

	const options: DisplayOption[] = OPTION_KEYS.map((displayKey) => {
		const parsed = parseOptionContent(getOptionText(soal, optionMap[displayKey]));
		return {
			displayKey,
			text: parsed.text,
			imageUrl: parsed.imageUrl
		};
	});

	return {
		id_soal: soal.id_soal,
		subtes: soal.subtes,
		topik_2026: soal.topik_2026,
		pertanyaan: soal.pertanyaan,
		gambar_url: soal.gambar_url,
		options,
		optionMap
	};
}

/**
 * Menghitung skor dan mengekstrak tipe_pengecoh_terpilih dari xray_json
 * berdasarkan huruf ASLI (originalKey) di database.
 */
export function gradeOriginalAnswer(
	soal: SoalRow,
	originalKey: OptionKey
): { skor: number; tipe_pengecoh: DistractorType; isBest: boolean; bobotTkp: Record<OptionKey, number> | null } {
	const xray: XRayData = JSON.parse(soal.xray_json);
	const analisis = xray.analisis_opsi.find((a) => a.opsi === originalKey);
	const tipe_pengecoh: DistractorType = analisis?.tipe_pengecoh ?? 'true_but_irrelevant';

	if (soal.subtes === 'TKP') {
		const bobot: Record<OptionKey, number> = soal.bobot_tkp_json
			? JSON.parse(soal.bobot_tkp_json)
			: { A: 1, B: 2, C: 3, D: 4, E: 5 };
		const skor = Number(bobot[originalKey] ?? 1);
		return { skor, tipe_pengecoh, isBest: skor === 5, bobotTkp: bobot };
	}

	const isBest = soal.kunci_jawaban === originalKey;
	return { skor: isBest ? 5 : 0, tipe_pengecoh, isBest, bobotTkp: null };
}

/**
 * Memetakan analisis_opsi di xray_json dari huruf asli ke huruf tampil (A-E)
 * sehingga Mode X-Ray konsisten dengan urutan opsi yang dilihat pengguna.
 */
export function mapXRayToDisplay(
	soal: SoalRow,
	optionMap: Record<OptionKey, OptionKey>
): {
	xray: XRayData;
	displayKunci: OptionKey;
	displayBobotTkp: Record<OptionKey, number> | null;
} {
	const rawXray: XRayData = JSON.parse(soal.xray_json);
	const bobotOrig: Record<OptionKey, number> | null = soal.bobot_tkp_json
		? JSON.parse(soal.bobot_tkp_json)
		: null;

	const mappedAnalisis = OPTION_KEYS.map((displayKey) => {
		const origKey = optionMap[displayKey];
		const found = rawXray.analisis_opsi.find((a) => a.opsi === origKey);
		return {
			opsi: displayKey,
			tipe_pengecoh: found?.tipe_pengecoh ?? ('true_but_irrelevant' as DistractorType),
			alasan: found?.alasan ?? ''
		};
	});

	let displayKunci: OptionKey = 'A';
	let displayBobotTkp: Record<OptionKey, number> | null = null;

	if (soal.subtes === 'TKP' && bobotOrig) {
		displayBobotTkp = {} as Record<OptionKey, number>;
		for (const displayKey of OPTION_KEYS) {
			const origKey = optionMap[displayKey];
			displayBobotTkp[displayKey] = bobotOrig[origKey];
			if (bobotOrig[origKey] === 5) displayKunci = displayKey;
		}
	} else {
		for (const displayKey of OPTION_KEYS) {
			if (optionMap[displayKey] === soal.kunci_jawaban) {
				displayKunci = displayKey;
				break;
			}
		}
	}

	return {
		xray: {
			...rawXray,
			analisis_opsi: mappedAnalisis
		},
		displayKunci,
		displayBobotTkp
	};
}
