import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	checkRateLimit,
	claimPendingSupporterTier,
	createAuthToken,
	createSession,
	hashPassword,
	isValidEmail,
	migrateGuestProgressToUser,
	validatePasswordStrength
} from '$lib/server/auth';
import { escapeHtml, sendTransactionalEmail } from '$lib/server/email';

export const POST: RequestHandler = async ({ request, locals, cookies, platform, url, getClientAddress }) => {
	const db = platform?.env?.DB;
	if (!db) return json({ error: 'Database belum terhubung.' }, { status: 500 });

	const ip = getClientAddress();
	const rl = await checkRateLimit(db, `register:${ip}`, 8, 900);
	if (!rl.allowed) {
		return json(
			{ error: `Terlalu banyak percobaan pendaftaran. Coba lagi dalam ${rl.retryAfterSeconds} detik.` },
			{ status: 429 }
		);
	}

	const body = await request.json().catch(() => null);
	const email = String(body?.email ?? '').trim().toLowerCase();
	const nama = String(body?.nama ?? '').trim();
	const password = String(body?.password ?? '');

	if (!isValidEmail(email)) {
		return json({ error: 'Format alamat email tidak valid.' }, { status: 400 });
	}
	if (nama.length < 2 || nama.length > 80) {
		return json({ error: 'Nama harus antara 2–80 karakter.' }, { status: 400 });
	}
	const pwError = validatePasswordStrength(password);
	if (pwError) {
		return json({ error: pwError }, { status: 400 });
	}

	const existing = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
	if (existing) {
		return json({ error: 'Email sudah terdaftar. Silakan masuk atau gunakan Lupa Kata Sandi.' }, { status: 409 });
	}

	const userId = `usr_${crypto.randomUUID()}`;
	const { hash, salt } = await hashPassword(password);

	await db
		.prepare(
			'INSERT INTO users (id, email, nama, password_hash, password_salt, email_verified) VALUES (?, ?, ?, ?, ?, 0)'
		)
		.bind(userId, email, nama, hash, salt)
		.run();

	await migrateGuestProgressToUser(db, locals.guestId, userId);
	const isSupporter = await claimPendingSupporterTier(db, userId, email);
	await createSession(db, userId, cookies, url.protocol === 'https:');

	// Kirim email verifikasi (tetap izinkan akses awal sambil memberi status verifikasi)
	const verifyToken = await createAuthToken(db, userId, 'verify_email', 60 * 24);
	const verifyUrl = `${url.origin}/auth/verify-email?token=${verifyToken}`;
	const mail = await sendTransactionalEmail({
		env: platform?.env,
		to: email,
		subject: 'Verifikasi Email — Doktor CPNS',
		html: `<p>Halo <strong>${escapeHtml(nama)}</strong>,</p><p>Klik tautan berikut untuk memverifikasi email akun Doktor CPNS kamu:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
		fallbackUrlForLog: verifyUrl
	});

	return json({
		ok: true,
		user: { id: userId, email, nama, role: 'peserta', tier: isSupporter ? 'supporter' : 'free', emailVerified: false },
		devVerifyUrl: mail.devMode && url.hostname === 'localhost' ? verifyUrl : undefined
	});
};
