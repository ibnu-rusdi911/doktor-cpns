import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { buildShuffledClientSoal, mapXRayToDisplay } from '$lib/server/shuffle';
import type { DistractorType, OptionKey, SessionPlanItem, SoalRow } from '$lib/types/skd';

export const load: PageServerLoad = async ({ params, locals, platform }) => {
	const db = platform?.env?.DB;
	if (!db) throw error(500, 'Database belum terhubung.');

	const sesi = await db
		.prepare('SELECT * FROM sesi_ujian WHERE id_sesi = ? AND user_id = ?')
		.bind(params.sesiId, locals.effectiveUserId)
		.first<{
			id_sesi: string;
			mode: string;
			subtes_filter: string | null;
			soal_plan_json: string;
			mulai_pada: string;
			selesai_pada: string | null;
			skor_twk: number;
			skor_tiu: number;
			skor_tkp: number;
			status: string;
		}>();

	if (!sesi) throw error(404, 'Sesi ujian tidak ditemukan.');

	const plan: SessionPlanItem[] = JSON.parse(sesi.soal_plan_json);
	const placeholders = plan.map(() => '?').join(',');
	const { results: soalRows } = await db
		.prepare(`SELECT * FROM soal_skd WHERE id_soal IN (${placeholders})`)
		.bind(...plan.map((p) => p.id_soal))
		.all<SoalRow>();

	const { results: riwayatRows } = await db
		.prepare('SELECT * FROM riwayat_jawaban WHERE sesi_id = ?')
		.bind(sesi.id_sesi)
		.all<{
			id_soal: string;
			jawaban_dipilih: OptionKey;
			tipe_pengecoh_terpilih: DistractorType;
			skor_diperoleh: number;
			durasi_detik: number;
		}>();

	const soalMap = new Map((soalRows ?? []).map((s) => [s.id_soal, s]));
	const riwayatMap = new Map((riwayatRows ?? []).map((r) => [r.id_soal, r]));

	const items = plan
		.map((p) => {
			const soal = soalMap.get(p.id_soal);
			if (!soal) return null;
			const clientSoal = buildShuffledClientSoal(soal, p.optionMap);
			const { xray, displayKunci, displayBobotTkp } = mapXRayToDisplay(soal, p.optionMap);
			const riwayat = riwayatMap.get(p.id_soal);

			// Reverse map originalKey -> displayKey untuk jawaban user
			let displayUserAnswer: OptionKey | null = null;
			if (riwayat) {
				for (const [dKey, oKey] of Object.entries(p.optionMap) as [OptionKey, OptionKey][]) {
					if (oKey === riwayat.jawaban_dipilih) {
						displayUserAnswer = dKey;
						break;
					}
				}
			}

			return {
				soal: clientSoal,
				xray,
				displayKunci,
				displayBobotTkp,
				displayUserAnswer,
				tipe_pengecoh_terpilih: riwayat?.tipe_pengecoh_terpilih ?? null,
				skor_diperoleh: riwayat?.skor_diperoleh ?? 0,
				durasi_detik: riwayat?.durasi_detik ?? 0,
				pembahasan_dasar: soal.pembahasan_dasar
			};
		})
		.filter((x): x is NonNullable<typeof x> => x !== null);

	return { sesi, items };
};
