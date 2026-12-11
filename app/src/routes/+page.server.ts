import type { PageServerLoad } from './$types';
import { getVerifiedSoalBank } from '$lib/server/db';

export const load: PageServerLoad = async ({ platform }) => {
	const db = platform?.env?.DB;
	const counts = { total: 0, TWK: 0, TIU: 0, TKP: 0 };

	if (db) {
		try {
			const bank = await getVerifiedSoalBank(db, platform?.env?.CACHE_KV);
			counts.total = bank.length;
			for (const s of bank) {
				counts[s.subtes]++;
			}
		} catch {
			// DB might not be migrated yet
		}
	}

	return { counts };
};
