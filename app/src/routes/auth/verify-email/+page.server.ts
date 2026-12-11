import type { PageServerLoad } from './$types';
import { consumeAuthToken } from '$lib/server/auth';

export const load: PageServerLoad = async ({ url, platform }) => {
	const db = platform?.env?.DB;
	const token = url.searchParams.get('token') ?? '';

	if (!db || !token) {
		return { verified: false, message: 'Token verifikasi tidak valid.' };
	}

	const userId = await consumeAuthToken(db, token, 'verify_email');
	if (!userId) {
		return { verified: false, message: 'Tautan verifikasi sudah kedaluwarsa atau pernah digunakan.' };
	}

	await db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').bind(userId).run();
	return { verified: true, message: 'Email kamu berhasil diverifikasi!' };
};
