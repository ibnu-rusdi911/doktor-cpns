import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	consumeAuthToken,
	hashPassword,
	invalidateAllUserSessions,
	validatePasswordStrength
} from '$lib/server/auth';

export const POST: RequestHandler = async ({ request, platform }) => {
	const db = platform?.env?.DB;
	if (!db) return json({ error: 'Database belum terhubung.' }, { status: 500 });

	const body = await request.json().catch(() => null);
	const token = String(body?.token ?? '').trim();
	const password = String(body?.password ?? '');

	const pwError = validatePasswordStrength(password);
	if (pwError) {
		return json({ error: pwError }, { status: 400 });
	}

	const userId = await consumeAuthToken(db, token, 'reset_password');
	if (!userId) {
		return json({ error: 'Tautan reset tidak valid atau sudah kedaluwarsa.' }, { status: 400 });
	}

	const { hash, salt } = await hashPassword(password);
	await db
		.prepare('UPDATE users SET password_hash = ?, password_salt = ?, email_verified = 1 WHERE id = ?')
		.bind(hash, salt, userId)
		.run();

	// Cabut seluruh sesi lama demi keamanan setelah reset password
	await invalidateAllUserSessions(db, userId);

	return json({ ok: true, message: 'Kata sandi berhasil diperbarui. Silakan masuk dengan sandi baru.' });
};
