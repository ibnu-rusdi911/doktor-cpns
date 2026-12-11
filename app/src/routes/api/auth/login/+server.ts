import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	checkRateLimit,
	createSession,
	isValidEmail,
	migrateGuestProgressToUser,
	verifyPassword
} from '$lib/server/auth';

export const POST: RequestHandler = async ({ request, locals, cookies, platform, url, getClientAddress }) => {
	const db = platform?.env?.DB;
	if (!db) return json({ error: 'Database belum terhubung.' }, { status: 500 });

	const body = await request.json().catch(() => null);
	const email = String(body?.email ?? '').trim().toLowerCase();
	const password = String(body?.password ?? '');

	if (!isValidEmail(email) || !password) {
		return json({ error: 'Format email atau kata sandi tidak valid.' }, { status: 400 });
	}

	const ip = getClientAddress();
	const rl = await checkRateLimit(db, `login:${ip}:${email}`, 10, 900);
	if (!rl.allowed) {
		return json(
			{ error: `Terlalu banyak percobaan login gagal. Tunggu ${rl.retryAfterSeconds} detik.` },
			{ status: 429 }
		);
	}

	const user = await db
		.prepare(
			'SELECT id, email, nama, role, email_verified, google_id, password_hash, password_salt FROM users WHERE email = ?'
		)
		.bind(email)
		.first<{
			id: string;
			email: string;
			nama: string;
			role: string;
			email_verified: number;
			google_id: string | null;
			password_hash: string;
			password_salt: string;
		}>();

	if (!user) {
		return json({ error: 'Email atau kata sandi salah.' }, { status: 401 });
	}

	if (!user.password_hash && user.google_id) {
		return json(
			{ error: 'Akun ini terdaftar via Google. Silakan klik "Masuk dengan Google" atau atur sandi lewat Lupa Kata Sandi.' },
			{ status: 401 }
		);
	}

	if (!(await verifyPassword(password, user.password_hash, user.password_salt))) {
		return json({ error: 'Email atau kata sandi salah.' }, { status: 401 });
	}

	await migrateGuestProgressToUser(db, locals.guestId, user.id);
	await createSession(db, user.id, cookies, url.protocol === 'https:');

	return json({
		ok: true,
		user: {
			id: user.id,
			email: user.email,
			nama: user.nama,
			role: user.role,
			emailVerified: Boolean(user.email_verified)
		}
	});
};
