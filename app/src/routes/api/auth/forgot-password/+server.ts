import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { checkRateLimit, createAuthToken, isValidEmail } from '$lib/server/auth';
import { escapeHtml, sendTransactionalEmail } from '$lib/server/email';

export const POST: RequestHandler = async ({ request, platform, url, getClientAddress }) => {
	const db = platform?.env?.DB;
	if (!db) return json({ error: 'Database belum terhubung.' }, { status: 500 });

	const body = await request.json().catch(() => null);
	const email = String(body?.email ?? '').trim().toLowerCase();

	if (!isValidEmail(email)) {
		return json({ error: 'Masukkan alamat email yang valid.' }, { status: 400 });
	}

	const ip = getClientAddress();
	const rl = await checkRateLimit(db, `forgot:${ip}`, 5, 900);
	if (!rl.allowed) {
		return json(
			{ error: `Terlalu banyak permintaan reset. Coba lagi dalam ${rl.retryAfterSeconds} detik.` },
			{ status: 429 }
		);
	}

	const user = await db
		.prepare('SELECT id, nama FROM users WHERE email = ?')
		.bind(email)
		.first<{ id: string; nama: string }>();

	let devResetUrl: string | undefined;

	// Selalu kembalikan respons netral agar tidak membocorkan apakah email terdaftar (anti account enumeration)
	if (user) {
		const token = await createAuthToken(db, user.id, 'reset_password', 30);
		const resetUrl = `${url.origin}/auth/reset-password?token=${token}`;
		const mail = await sendTransactionalEmail({
			env: platform?.env,
			to: email,
			subject: 'Reset Kata Sandi — Doktor CPNS',
			html: `<p>Halo <strong>${escapeHtml(user.nama)}</strong>,</p><p>Klik tautan berikut untuk mengatur ulang kata sandi kamu (berlaku 30 menit):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
			fallbackUrlForLog: resetUrl
		});

		if (mail.devMode && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')) {
			devResetUrl = resetUrl;
		}
	}

	return json({
		ok: true,
		message: 'Jika email terdaftar, tautan reset kata sandi telah dikirim (berlaku 30 menit).',
		devResetUrl
	});
};
