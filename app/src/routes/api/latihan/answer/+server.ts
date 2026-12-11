import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkRateLimit } from '$lib/server/auth';
import { getGuestAnsweredCount, getUserTodayAnsweredCount } from '$lib/server/db';
import { gradeOriginalAnswer, mapXRayToDisplay } from '$lib/server/shuffle';
import {
	GUEST_FREE_LIMIT,
	LOGIN_DAILY_LIMIT,
	type OptionKey,
	type SoalRow
} from '$lib/types/skd';

const VALID_OPT_SET = new Set(['A', 'B', 'C', 'D', 'E']);

function isValidOptionMap(map: unknown): map is Record<OptionKey, OptionKey> {
	if (!map || typeof map !== 'object') return false;
	const rec = map as Record<string, unknown>;
	const vals = new Set<string>();
	for (const k of VALID_OPT_SET) {
		const v = rec[k];
		if (typeof v !== 'string' || !VALID_OPT_SET.has(v)) return false;
		vals.add(v);
	}
	return vals.size === 5;
}

export const POST: RequestHandler = async ({ request, locals, platform, getClientAddress }) => {
	const db = platform?.env?.DB;
	if (!db) return json({ error: 'Database belum terhubung.' }, { status: 500 });

	// Anti-scraping rate limit per IP (maks 60 jawaban per 5 menit)
	const ip = getClientAddress();
	const rl = await checkRateLimit(db, `ans:${ip}`, 60, 300);
	if (!rl.allowed) {
		return json(
			{ error: `Aktivitas terlalu cepat. Tunggu ${rl.retryAfterSeconds} detik sebelum melanjutkan.` },
			{ status: 429 }
		);
	}

	// 1. Cek kuota tamu (10 soal total)
	if (!locals.user) {
		const count = await getGuestAnsweredCount(db, locals.guestId);
		if (count >= GUEST_FREE_LIMIT) {
			return json(
				{
					code: 'GUEST_LIMIT_REACHED',
					error: `Kuota gratis ${GUEST_FREE_LIMIT} pertanyaan sudah habis. Daftar atau masuk gratis untuk akses 1 modul penuh per hari.`,
					limit: GUEST_FREE_LIMIT,
					answered: count
				},
				{ status: 403 }
			);
		}
	} else if (locals.user.tier !== 'supporter') {
		// 2. Cek kuota harian akun login free (1 modul = 110 soal/hari WIB)
		const todayCount = await getUserTodayAnsweredCount(db, locals.user.id);
		if (todayCount >= LOGIN_DAILY_LIMIT) {
			return json(
				{
					code: 'DAILY_LIMIT_REACHED',
					error: `Kuota 1 modul harian (${LOGIN_DAILY_LIMIT} soal/hari) sudah tercapai. Reset pukul 00:00 WIB atau aktifkan Akun Bebas via SociaBuzz.`,
					limit: LOGIN_DAILY_LIMIT,
					answered: todayCount
				},
				{ status: 403 }
			);
		}
	}

	const body = await request.json().catch(() => null);
	const id_soal = String(body?.id_soal ?? '');
	const displayAnswer = String(body?.jawaban_dipilih ?? '') as OptionKey;
	const optionMap = body?.optionMap as Record<OptionKey, OptionKey> | undefined;
	const durasi_detik = Math.max(1, Math.min(3600, Math.round(Number(body?.durasi_detik ?? 0))));
	const mode_xray_dipakai = body?.mode_xray_dipakai ? 1 : 0;

	if (!id_soal || !VALID_OPT_SET.has(displayAnswer) || !isValidOptionMap(optionMap)) {
		return json({ error: 'Data jawaban atau peta opsi tidak valid.' }, { status: 400 });
	}

	const soal = await db
		.prepare("SELECT * FROM soal_skd WHERE id_soal = ? AND status_kurasi = 'verified'")
		.bind(id_soal)
		.first<SoalRow>();

	if (!soal) return json({ error: 'Soal tidak ditemukan.' }, { status: 404 });

	const originalKey = optionMap[displayAnswer];
	const { skor, tipe_pengecoh, isBest } = gradeOriginalAnswer(soal, originalKey);
	const { xray, displayKunci, displayBobotTkp } = mapXRayToDisplay(soal, optionMap);

	const riwayatId = `ans_${crypto.randomUUID()}`;
	await db
		.prepare(
			`INSERT INTO riwayat_jawaban
			 (id, sesi_id, user_id, id_soal, jawaban_dipilih, tipe_pengecoh_terpilih, skor_diperoleh, durasi_detik, mode_xray_dipakai)
			 VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?)`
		)
		.bind(
			riwayatId,
			locals.effectiveUserId,
			id_soal,
			originalKey,
			tipe_pengecoh,
			skor,
			durasi_detik,
			mode_xray_dipakai
		)
		.run();

	let remainingFreeQuota: number | null = null;
	let remainingDailyQuota: number | null = null;

	if (!locals.user) {
		const updatedCount = await getGuestAnsweredCount(db, locals.guestId);
		remainingFreeQuota = Math.max(0, GUEST_FREE_LIMIT - updatedCount);
	} else if (locals.user.tier !== 'supporter') {
		const updatedToday = await getUserTodayAnsweredCount(db, locals.user.id);
		remainingDailyQuota = Math.max(0, LOGIN_DAILY_LIMIT - updatedToday);
	}

	return json({
		ok: true,
		skor,
		isBest,
		tipe_pengecoh,
		displayKunci,
		displayBobotTkp,
		xray,
		pembahasan_dasar: soal.pembahasan_dasar,
		remainingFreeQuota,
		remainingDailyQuota
	});
};
