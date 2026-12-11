import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	getGuestAnsweredCount,
	getUserTodayAnsweredCount,
	getVerifiedSoalBank
} from '$lib/server/db';
import { buildShuffledClientSoal, shuffleArray } from '$lib/server/shuffle';
import {
	GUEST_FREE_LIMIT,
	LOGIN_DAILY_LIMIT,
	type SessionPlanItem,
	type Subtes
} from '$lib/types/skd';

export const POST: RequestHandler = async ({ request, locals, platform }) => {
	const db = platform?.env?.DB;
	if (!db) return json({ error: 'Database belum terhubung.' }, { status: 500 });

	const body = await request.json().catch(() => ({}));
	const subtesRaw = body?.subtes ? String(body.subtes).toUpperCase() : null;
	const subtesFilter: Subtes | null =
		subtesRaw && ['TWK', 'TIU', 'TKP'].includes(subtesRaw) ? (subtesRaw as Subtes) : null;

	let maxQuestions = 110;

	if (!locals.user) {
		const answered = await getGuestAnsweredCount(db, locals.guestId);
		const remaining = Math.max(0, GUEST_FREE_LIMIT - answered);
		if (remaining <= 0) {
			return json(
				{
					code: 'GUEST_LIMIT_REACHED',
					error: `Kuota gratis ${GUEST_FREE_LIMIT} soal telah habis. Login untuk membuka 1 modul penuh per hari.`
				},
				{ status: 403 }
			);
		}
		maxQuestions = remaining;
	} else if (locals.user.tier !== 'supporter') {
		const todayCount = await getUserTodayAnsweredCount(db, locals.user.id);
		const remainingToday = Math.max(0, LOGIN_DAILY_LIMIT - todayCount);
		if (remainingToday <= 0) {
			return json(
				{
					code: 'DAILY_LIMIT_REACHED',
					error: `Kuota 1 modul harian (${LOGIN_DAILY_LIMIT} soal/hari) sudah tercapai. Reset pukul 00:00 WIB atau aktifkan Akun Bebas via SociaBuzz.`
				},
				{ status: 403 }
			);
		}
		maxQuestions = Math.min(110, remainingToday);
	}

	const bank = await getVerifiedSoalBank(db, platform?.env?.CACHE_KV, subtesFilter);
	if (bank.length === 0) {
		return json({ error: 'Bank soal terverifikasi masih kosong.' }, { status: 404 });
	}

	const ordered = subtesFilter
		? shuffleArray(bank)
		: [
				...shuffleArray(bank.filter((s) => s.subtes === 'TWK')),
				...shuffleArray(bank.filter((s) => s.subtes === 'TIU')),
				...shuffleArray(bank.filter((s) => s.subtes === 'TKP'))
			];

	const selected = ordered.slice(0, maxQuestions);
	const clientQuestions = selected.map((s) => buildShuffledClientSoal(s));
	const plan: SessionPlanItem[] = clientQuestions.map((q) => ({
		id_soal: q.id_soal,
		optionMap: q.optionMap
	}));

	const sesiId = `sesi_${crypto.randomUUID()}`;
	await db
		.prepare(
			`INSERT INTO sesi_ujian (id_sesi, user_id, mode, subtes_filter, soal_plan_json, status)
			 VALUES (?, ?, 'simulasi', ?, ?, 'berjalan')`
		)
		.bind(sesiId, locals.effectiveUserId, subtesFilter, JSON.stringify(plan))
		.run();

	const durationSeconds = Math.max(300, Math.round((selected.length / 110) * 100 * 60));

	return json({
		ok: true,
		sesiId,
		durationSeconds,
		isGuestLimited: !locals.user,
		questions: clientQuestions
	});
};
