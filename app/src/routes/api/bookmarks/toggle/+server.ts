import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals, platform }) => {
	const db = platform?.env?.DB;
	if (!db) return json({ error: 'Database belum terhubung.' }, { status: 500 });

	const body = await request.json().catch(() => null);
	const id_soal = String(body?.id_soal ?? '').trim();
	if (!id_soal) return json({ error: 'id_soal wajib diisi.' }, { status: 400 });

	const existsSoal = await db
		.prepare("SELECT id_soal FROM soal_skd WHERE id_soal = ? AND status_kurasi = 'verified'")
		.bind(id_soal)
		.first();
	if (!existsSoal) return json({ error: 'Soal tidak ditemukan.' }, { status: 404 });

	const existing = await db
		.prepare('SELECT id_soal FROM bookmarks WHERE user_id = ? AND id_soal = ?')
		.bind(locals.effectiveUserId, id_soal)
		.first();

	if (existing) {
		await db
			.prepare('DELETE FROM bookmarks WHERE user_id = ? AND id_soal = ?')
			.bind(locals.effectiveUserId, id_soal)
			.run();
		return json({ ok: true, bookmarked: false });
	}

	await db
		.prepare('INSERT OR IGNORE INTO bookmarks (user_id, id_soal) VALUES (?, ?)')
		.bind(locals.effectiveUserId, id_soal)
		.run();
	return json({ ok: true, bookmarked: true });
};
