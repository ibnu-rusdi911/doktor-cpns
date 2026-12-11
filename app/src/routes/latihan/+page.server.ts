import type { PageServerLoad } from './$types';
import {
	getAnsweredSoalIds,
	getBookmarkedSoalIds,
	getMissedSoalIds,
	getVerifiedSoalBank
} from '$lib/server/db';
import { buildShuffledClientSoal, shuffleArray } from '$lib/server/shuffle';
import { GUEST_FREE_LIMIT, LOGIN_DAILY_LIMIT, type SoalRow, type Subtes } from '$lib/types/skd';

const ALLOWED_PACK_SIZES = [10, 20, 30] as const;

function pickPrioritized(pool: SoalRow[], seenSet: Set<string>, limit: number): SoalRow[] {
	const unseen = shuffleArray(pool.filter((s) => !seenSet.has(s.id_soal)));
	if (unseen.length >= limit) return unseen.slice(0, limit);
	const seen = shuffleArray(pool.filter((s) => seenSet.has(s.id_soal)));
	return [...unseen, ...seen].slice(0, limit);
}

/**
 * Ambil paket proporsional bergaya CAT BKN (TWK ~27%, TIU ~32%, TKP ~41%)
 * dengan memprioritaskan soal yang belum pernah dikerjakan peserta.
 */
function buildCatMiniPack(bank: SoalRow[], seenSet: Set<string>, packSize: number): SoalRow[] {
	const twkTarget = Math.max(1, Math.round(packSize * (30 / 110)));
	const tiuTarget = Math.max(1, Math.round(packSize * (35 / 110)));
	const tkpTarget = Math.max(1, packSize - twkTarget - tiuTarget);

	const twk = pickPrioritized(
		bank.filter((s) => s.subtes === 'TWK'),
		seenSet,
		twkTarget
	);
	const tiu = pickPrioritized(
		bank.filter((s) => s.subtes === 'TIU'),
		seenSet,
		tiuTarget
	);
	const tkp = pickPrioritized(
		bank.filter((s) => s.subtes === 'TKP'),
		seenSet,
		tkpTarget
	);

	const picked = [...twk, ...tiu, ...tkp];
	if (picked.length < packSize) {
		const pickedIds = new Set(picked.map((s) => s.id_soal));
		const remainder = pickPrioritized(
			bank.filter((s) => !pickedIds.has(s.id_soal)),
			seenSet,
			packSize - picked.length
		);
		picked.push(...remainder);
	}
	return picked;
}

export const load: PageServerLoad = async ({ url, locals, platform }) => {
	const db = platform?.env?.DB;
	const subtesParam = url.searchParams.get('subtes')?.toUpperCase() ?? null;
	const topikParam = url.searchParams.get('topik') ?? null;
	const modeParam = url.searchParams.get('mode') ?? null; // 'terapi' | 'bookmark' | null
	const pengecohParam = url.searchParams.get('pengecoh') ?? null;
	const rawSize = Number(url.searchParams.get('jumlah') ?? 20);
	const packSize = (ALLOWED_PACK_SIZES as readonly number[]).includes(rawSize) ? rawSize : 20;
	const seedParam = url.searchParams.get('paket') ?? '1';

	const subtesFilter: Subtes | null =
		subtesParam && ['TWK', 'TIU', 'TKP'].includes(subtesParam) ? (subtesParam as Subtes) : null;

	const isGuestLocked = !locals.user && locals.guestAnsweredCount >= GUEST_FREE_LIMIT;
	const isDailyLocked =
		Boolean(locals.user && locals.user.tier !== 'supporter') &&
		locals.dailyAnsweredCount >= LOGIN_DAILY_LIMIT;

	if (!db) {
		return {
			questions: [],
			totalBankAvailable: 0,
			packSize,
			seedParam,
			subtesFilter,
			topikParam,
			modeParam,
			pengecohParam,
			bookmarkedIds: [] as string[],
			isGuestLocked,
			isDailyLocked
		};
	}

	const [bookmarkedIds, answeredIds, fullBank] = await Promise.all([
		getBookmarkedSoalIds(db, locals.effectiveUserId),
		getAnsweredSoalIds(db, locals.effectiveUserId, locals.user?.diagnosaResetAt ?? null),
		getVerifiedSoalBank(db, platform?.env?.CACHE_KV, subtesFilter)
	]);

	let bank = fullBank;

	if (modeParam === 'bookmark') {
		const bSet = new Set(bookmarkedIds);
		bank = bank.filter((s) => bSet.has(s.id_soal));
	} else if (modeParam === 'terapi') {
		const missedIds = await getMissedSoalIds(
			db,
			locals.effectiveUserId,
			pengecohParam,
			locals.user?.diagnosaResetAt ?? null
		);
		const mSet = new Set(missedIds);
		bank = bank.filter((s) => mSet.has(s.id_soal));
	}

	if (topikParam) {
		bank = bank.filter((s) => s.topik_2026.toLowerCase() === topikParam.toLowerCase());
	}

	const totalBankAvailable = bank.length;
	const seenSet = new Set(answeredIds);

	// Format Paket CAT Mini: batasi per paket (default 20 soal) agar ringan di HP & aman dari scraping
	const selectedSoal =
		!subtesFilter && !modeParam && !topikParam
			? buildCatMiniPack(bank, seenSet, packSize)
			: pickPrioritized(bank, seenSet, packSize);

	const questions = selectedSoal.map((s) => buildShuffledClientSoal(s));

	return {
		questions,
		totalBankAvailable,
		packSize,
		seedParam,
		subtesFilter,
		topikParam,
		modeParam,
		pengecohParam,
		bookmarkedIds,
		isGuestLocked,
		isDailyLocked
	};
};
