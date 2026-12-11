import type { PageServerLoad } from './$types';
import { getAnalitikUser } from '$lib/server/db';

export const load: PageServerLoad = async ({ locals, platform }) => {
	const db = platform?.env?.DB;
	if (!db) {
		return {
			analitik: {
				totalDijawab: 0,
				totalBenarAtauSkor5: 0,
				rataDurasiTiu: null,
				pengecohTerbanyak: [],
				perSubtes: [],
				perTopik: [],
				riwayatSesi: []
			}
		};
	}

	const analitik = await getAnalitikUser(
		db,
		locals.effectiveUserId,
		locals.user?.diagnosaResetAt ?? null
	);
	return { analitik };
};
