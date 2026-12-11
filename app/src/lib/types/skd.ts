export type Subtes = 'TWK' | 'TIU' | 'TKP';
export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export type KeywordRole =
	| 'konteks_inti'
	| 'jebakan_negasi_atau_dikotomi'
	| 'indikator_skor_tinggi'
	| 'angka_atau_syarat';

export type DistractorType =
	| 'kunci_terbaik'
	| 'true_but_irrelevant'
	| 'semantic_trap'
	| 'role_mismatch'
	| 'procedural_trap'
	| 'partial_rule_match'
	| 'overgeneralization_or_fallacy'
	| 'heroik_melanggar_sop'
	| 'normatif_tanpa_solusi'
	| 'pasif_lempar_bola';

export interface KataKunciItem {
	frasa: string;
	peran: KeywordRole;
	catatan_singkat: string;
}

export interface AnalisisOpsiItem {
	opsi: OptionKey;
	tipe_pengecoh: DistractorType;
	alasan: string;
}

export interface JalurKilatTiu {
	cara_baku: string;
	trik_cepat: string;
	estimasi_detik: number;
}

export interface KalibrasiTkp {
	ranah_kompetensi: string;
	pembeda_skor_5: string;
	jebakan_umum: string;
}

export interface XRayData {
	kata_kunci: KataKunciItem[];
	analisis_opsi: AnalisisOpsiItem[];
	jalur_kilat_tiu: JalurKilatTiu | null;
	kalibrasi_tkp: KalibrasiTkp | null;
	pola_prediksi: string;
	perlu_review_manual: boolean;
}

export interface SoalRow {
	id_soal: string;
	subtes: Subtes;
	topik_2026: string;
	pertanyaan: string;
	gambar_url: string | null;
	opsi_a: string;
	opsi_b: string;
	opsi_c: string;
	opsi_d: string;
	opsi_e: string;
	kunci_jawaban: OptionKey | null;
	bobot_tkp_json: string | null;
	pembahasan_dasar: string | null;
	xray_json: string;
	status_kurasi: 'draft' | 'perlu_review' | 'verified';
}

export interface SessionPlanItem {
	id_soal: string;
	/** Maps displayed option (A-E) to original DB option (A-E) */
	optionMap: Record<OptionKey, OptionKey>;
}

export interface DisplayOption {
	displayKey: OptionKey;
	text: string;
	imageUrl: string | null;
}

export interface ClientSoal {
	id_soal: string;
	subtes: Subtes;
	topik_2026: string;
	pertanyaan: string;
	gambar_url: string | null;
	options: DisplayOption[];
	optionMap: Record<OptionKey, OptionKey>;
}

export type AccountTier = 'free' | 'supporter';

export const GUEST_FREE_LIMIT = 10;
export const LOGIN_DAILY_LIMIT = 110; // 1 modul penuh SKD per hari (reset 00:00 WIB)
export const SUPPORTER_MIN_AMOUNT = 1000; // Rp 1.000 via SociaBuzz (ubah ke 10000 jika selesai uji coba)

export const PASSING_GRADES_2026: Record<Subtes, number> = {
	TWK: 65,
	TIU: 80,
	TKP: 166
};

export const DISTRACTOR_META: Record<
	DistractorType,
	{ label: string; short: string; badgeClass: string; desc: string }
> = {
	kunci_terbaik: {
		label: 'Kunci Terbaik',
		short: 'Kunci / Skor 5',
		badgeClass:
			'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/35',
		desc: 'Jawaban paling tepat (TWK/TIU) atau bobot skor 5 (TKP).'
	},
	true_but_irrelevant: {
		label: 'True but Irrelevant',
		short: 'Benar tapi Melenceng',
		badgeClass:
			'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/35',
		desc: 'Pernyataan benar secara normatif, tetapi tidak menjawab akar masalah soal.'
	},
	semantic_trap: {
		label: 'Semantic Trap',
		short: 'Jebakan Diksi Kembar',
		badgeClass:
			'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/35',
		desc: 'Membenturkan konsep mirip secara halus (misal Nasionalisme vs Patriotisme).'
	},
	role_mismatch: {
		label: 'Role Mismatch',
		short: 'Salah Kewenangan',
		badgeClass:
			'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/35',
		desc: 'Tindakan terdengar baik tetapi di luar kewenangan tokoh/lembaga pada soal.'
	},
	procedural_trap: {
		label: 'Procedural Trap',
		short: 'Jebakan Salah Hitung',
		badgeClass:
			'bg-orange-50 text-orange-800 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/35',
		desc: 'Angka pengecoh adalah hasil persis dari kesalahan langkah hitung umum.'
	},
	partial_rule_match: {
		label: 'Partial-Rule Match',
		short: 'Pola Parsial',
		badgeClass:
			'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200 dark:bg-fuchsia-500/15 dark:text-fuchsia-300 dark:border-fuchsia-500/35',
		desc: 'Hanya memenuhi 1 aturan dari 2-3 aturan simultan (khas Matriks 3×3).'
	},
	overgeneralization_or_fallacy: {
		label: 'Overgeneralization / Fallacy',
		short: 'Overclaim / Fallacy',
		badgeClass:
			'bg-red-50 text-red-800 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/35',
		desc: 'Kesimpulan mutlak dari data terbatas (selalu, pasti, semua) atau sesat pikir.'
	},
	heroik_melanggar_sop: {
		label: 'Heroik Melanggar SOP',
		short: 'Heroik Langgar SOP',
		badgeClass:
			'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/35',
		desc: 'Terlihat tegas/heroik (bias faking good), tetapi melanggar SOP/keamanan/koordinasi.'
	},
	normatif_tanpa_solusi: {
		label: 'Normatif Tanpa Solusi',
		short: 'Sopan Tanpa Solusi',
		badgeClass:
			'bg-yellow-50 text-yellow-800 border-yellow-200 dark:bg-yellow-500/15 dark:text-yellow-300 dark:border-yellow-500/35',
		desc: 'Berbunyi sangat sopan/positif/klise, tetapi tidak memecahkan masalah konkret.'
	},
	pasif_lempar_bola: {
		label: 'Pasif / Lempar Bola',
		short: 'Pasif / Abai',
		badgeClass:
			'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-500/20 dark:text-slate-300 dark:border-slate-500/35',
		desc: 'Menunggu arahan tanpa inisiatif, mengabaikan masalah, atau melempar tanggung jawab.'
	}
};

export const KEYWORD_ROLE_META: Record<
	KeywordRole,
	{ label: string; highlightClass: string; dotClass: string }
> = {
	konteks_inti: {
		label: 'Konteks Inti',
		highlightClass:
			'bg-teal-100 text-teal-950 border-b-2 border-teal-500 dark:bg-teal-500/20 dark:text-teal-100 dark:border-teal-400',
		dotClass: 'bg-teal-500 dark:bg-teal-400'
	},
	jebakan_negasi_atau_dikotomi: {
		label: 'Jebakan Negasi / Dikotomi',
		highlightClass:
			'bg-rose-100 text-rose-950 border-b-2 border-rose-500 dark:bg-rose-500/20 dark:text-rose-100 dark:border-rose-400',
		dotClass: 'bg-rose-500 dark:bg-rose-400'
	},
	indikator_skor_tinggi: {
		label: 'Indikator Skor Tinggi',
		highlightClass:
			'bg-emerald-100 text-emerald-950 border-b-2 border-emerald-500 dark:bg-emerald-500/20 dark:text-emerald-100 dark:border-emerald-400',
		dotClass: 'bg-emerald-500 dark:bg-emerald-400'
	},
	angka_atau_syarat: {
		label: 'Angka / Syarat Kunci',
		highlightClass:
			'bg-amber-100 text-amber-950 border-b-2 border-amber-500 dark:bg-amber-500/20 dark:text-amber-100 dark:border-amber-400',
		dotClass: 'bg-amber-500 dark:bg-amber-400'
	}
};
