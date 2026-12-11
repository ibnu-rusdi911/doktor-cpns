import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { gradeOriginalAnswer } from '$lib/server/shuffle';
import type { OptionKey, SessionPlanItem, SoalRow } from '$lib/types/skd';

interface SubmittedAnswer {
	id_soal: string;
	jawaban_dipilih: OptionKey;
	durasi_detik: number;
}

export const POST: RequestHandler = async ({ request, locals, platform }) => {
	const db = platform?.env?.DB;
	if (!db) return json({ error: 'Database belum terhubung.' }, { status: 500 });

	const body = await request.json().catch(() => null);
	const sesiId = String(body?.sesiId ?? '');
	const answers = (body?.answers ?? []) as SubmittedAnswer[];

	if (!sesiId || !Array.isArray(answers)) {
		return json({ error: 'Payload simulasi tidak valid.' }, { status: 400 });
	}

	const sesi = await db
		.prepare('SELECT * FROM sesi_ujian WHERE id_sesi = ? AND user_id = ?')
		.bind(sesiId, locals.effectiveUserId)
		.first<{ id_sesi: string; soal_plan_json: string; status: string }>();

	if (!sesi) {
		return json({ error: 'Sesi simulasi tidak ditemukan.' }, { status: 404 });
	}

	// Anti double-submit / replay attack
	if (sesi.status === 'selesai') {
		return json({ error: 'Sesi simulasi ini sudah diselesaikan sebelumnya.' }, { status: 409 });
	}

	const plan: SessionPlanItem[] = JSON.parse(sesi.soal_plan_json);
	const planMap = new Map(plan.map((p) => [p.id_soal, p.optionMap]));

	// Deduplikasi jawaban berdasarkan id_soal agar tidak bisa mengirim 1 soal berkali-kali dalam 1 submit
	const dedupMap = new Map<string, SubmittedAnswer>();
	for (const a of answers) {
		if (a?.id_soal && planMap.has(a.id_soal) && ['A', 'B', 'C', 'D', 'E'].includes(a.jawaban_dipilih)) {
			dedupMap.set(a.id_soal, a);
		}
	}
	const uniqueAnswers = [...dedupMap.values()];

	// Ambil seluruh soal yang ada di plan
	const placeholders = plan.map(() => '?').join(',');
	const { results: soalRows } = await db
		.prepare(`SELECT * FROM soal_skd WHERE id_soal IN (${placeholders})`)
		.bind(...plan.map((p) => p.id_soal))
		.all<SoalRow>();
	const soalMap = new Map((soalRows ?? []).map((s) => [s.id_soal, s]));

	let skorTwk = 0;
	let skorTiu = 0;
	let skorTkp = 0;

	const statements: D1PreparedStatement[] = [];

	for (const ans of uniqueAnswers) {
		if (!['A', 'B', 'C', 'D', 'E'].includes(ans.jawaban_dipilih)) continue;
		const soal = soalMap.get(ans.id_soal);
		const optMap = planMap.get(ans.id_soal);
		if (!soal || !optMap) continue;

		const originalKey = optMap[ans.jawaban_dipilih];
		const { skor, tipe_pengecoh } = gradeOriginalAnswer(soal, originalKey);

		if (soal.subtes === 'TWK') skorTwk += skor;
		else if (soal.subtes === 'TIU') skorTiu += skor;
		else if (soal.subtes === 'TKP') skorTkp += skor;

		statements.push(
			db
				.prepare(
					`INSERT INTO riwayat_jawaban
					 (id, sesi_id, user_id, id_soal, jawaban_dipilih, tipe_pengecoh_terpilih, skor_diperoleh, durasi_detik, mode_xray_dipakai)
					 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`
				)
				.bind(
					`ans_${crypto.randomUUID()}`,
					sesiId,
					locals.effectiveUserId,
					ans.id_soal,
					originalKey,
					tipe_pengecoh,
					skor,
					Math.max(1, Math.round(Number(ans.durasi_detik ?? 0)))
				)
		);
	}

	statements.push(
		db
			.prepare(
				`UPDATE sesi_ujian
				 SET status = 'selesai', selesai_pada = datetime('now'), skor_twk = ?, skor_tiu = ?, skor_tkp = ?
				 WHERE id_sesi = ?`
			)
			.bind(skorTwk, skorTiu, skorTkp, sesiId)
	);

	await db.batch(statements);

	return json({
		ok: true,
		sesiId,
		skor: { twk: skorTwk, tiu: skorTiu, tkp: skorTkp, total: skorTwk + skorTiu + skorTkp }
	});
};
