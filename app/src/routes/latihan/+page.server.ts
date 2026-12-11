import type { PageServerLoad } from './$types';
import { getBookmarkedSoalIds, getMissedSoalIds, getVerifiedSoalBank } from '$lib/server/db';
import { buildShuffledClientSoal, shuffleArray } from '$lib/server/shuffle';
import { GUEST_FREE_LIMIT, LOGIN_DAILY_LIMIT, type Subtes } from '$lib/types/skd';

export const load: PageServerLoad = async ({ url, locals, platform }) => {
	const db = platform?.env?.DB;
	const subtesParam = url.searchParams.get('subtes')?.toUpperCase() ?? null;
	const topikParam = url.searchParams.get('topik') ?? null;
	const modeParam = url.searchParams.get('mode') ?? null; // 'terapi' | 'bookmark' | null
	const pengecohParam = url.searchParams.get('pengecoh') ?? null;
	const subtesFilter: Subtes | null =
		subtesParam && ['TWK', 'TIU', 'TKP'].includes(subtesParam) ? (subtesParam as Subtes) : null;

	const isGuestLocked = !locals.user && locals.guestAnsweredCount >= GUEST_FREE_LIMIT;
	const isDailyLocked =
		Boolean(locals.user && locals.user.tier !== 'supporter') &&
		locals.dailyAnsweredCount >= LOGIN_DAILY_LIMIT;

	if (!db) {
		return {
			questions: [],
			subtesFilter,
			topikParam,
			modeParam,
			pengecohParam,
			bookmarkedIds: [] as string[],
			isGuestLocked,
			isDailyLocked
		};
	}

	const bookmarkedIds = await getBookmarkedSoalIds(db, locals.effectiveUserId);
	let bank = await getVerifiedSoalBank(db, platform?.env?.CACHE_KV, subtesFilter);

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

	const questions = shuffleArray(bank).map((s) => buildShuffledClientSoal(s));

	return {
		questions,
		subtesFilter,
		topikParam,
		modeParam,
		pengecohParam,
		bookmarkedIds,
		isGuestLocked,
		isDailyLocked
	};
};
