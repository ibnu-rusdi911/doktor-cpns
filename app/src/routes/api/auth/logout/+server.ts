import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { destroySession } from '$lib/server/auth';

export const POST: RequestHandler = async ({ cookies, platform }) => {
	const db = platform?.env?.DB;
	if (db) {
		await destroySession(db, cookies);
	}
	return json({ ok: true });
};
