import type { LayoutServerLoad } from './$types';
import { GUEST_FREE_LIMIT, LOGIN_DAILY_LIMIT, SUPPORTER_MIN_AMOUNT } from '$lib/types/skd';

export const load: LayoutServerLoad = async ({ locals, platform }) => {
	const isSupporter = locals.user?.tier === 'supporter';

	return {
		user: locals.user,
		guestAnsweredCount: locals.guestAnsweredCount,
		guestFreeLimit: GUEST_FREE_LIMIT,
		remainingFreeQuota: locals.user
			? null
			: Math.max(0, GUEST_FREE_LIMIT - locals.guestAnsweredCount),
		dailyAnsweredCount: locals.dailyAnsweredCount,
		loginDailyLimit: LOGIN_DAILY_LIMIT,
		remainingDailyQuota:
			locals.user && !isSupporter
				? Math.max(0, LOGIN_DAILY_LIMIT - locals.dailyAnsweredCount)
				: null,
		supporterMinAmount: SUPPORTER_MIN_AMOUNT,
		sociabuzzUrl: platform?.env?.SOCIABUZZ_URL || 'https://sociabuzz.com'
	};
};
