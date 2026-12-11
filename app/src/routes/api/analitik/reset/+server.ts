import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/**
 * Reset Diagnosa Psikometri khusus akun login.
 * Menggunakan timestamp `diagnosa_reset_at` (bukan menghapus `riwayat_jawaban`)
 * agar kuota harian 1 modul tidak bisa diakali dengan reset berulang.
 */
export const POST: RequestHandler = async ({ locals, platform }) => {
	if (!locals.user) {
		return json({ error: 'Silakan masuk terlebih dahulu untuk mereset diagnosa.' }, { status: 401 });
	}
	const db = platform?.env?.DB;
	if (!db) return json({ error: 'Database belum terhubung.' }, { status: 500 });

	const nowSqlite = new Date().toISOString().slice(0, 19).replace('T', ' ');
	await db
		.prepare('UPDATE users SET diagnosa_reset_at = ? WHERE id = ?')
		.bind(nowSqlite, locals.user.id)
		.run();

	return json({ ok: true, resetAt: nowSqlite });
};
