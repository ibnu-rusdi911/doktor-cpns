import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	claimPendingSupporterTier,
	createSession,
	migrateGuestProgressToUser,
	OAUTH_STATE_COOKIE
} from '$lib/server/auth';

export const GET: RequestHandler = async ({ url, cookies, locals, platform }) => {
	const db = platform?.env?.DB;
	const clientId = platform?.env?.GOOGLE_CLIENT_ID;
	const clientSecret = platform?.env?.GOOGLE_CLIENT_SECRET;

	if (!db || !clientId || !clientSecret) {
		throw redirect(302, '/auth?error=google_not_configured');
	}

	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');
	const savedState = cookies.get(OAUTH_STATE_COOKIE);
	cookies.delete(OAUTH_STATE_COOKIE, { path: '/' });

	if (!code || !state || !savedState || state !== savedState) {
		throw redirect(302, '/auth?error=google_state_invalid');
	}

	const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			code,
			client_id: clientId,
			client_secret: clientSecret,
			redirect_uri: `${url.origin}/api/auth/google/callback`,
			grant_type: 'authorization_code'
		})
	});

	if (!tokenRes.ok) {
		throw redirect(302, '/auth?error=google_token_failed');
	}

	const tokenData = (await tokenRes.json()) as { access_token?: string };
	if (!tokenData.access_token) {
		throw redirect(302, '/auth?error=google_token_failed');
	}

	const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
		headers: { Authorization: `Bearer ${tokenData.access_token}` }
	});

	if (!userRes.ok) {
		throw redirect(302, '/auth?error=google_profile_failed');
	}

	const profile = (await userRes.json()) as {
		sub?: string;
		email?: string;
		email_verified?: boolean;
		name?: string;
	};

	if (!profile.sub || !profile.email || !profile.email_verified) {
		throw redirect(302, '/auth?error=google_email_unverified');
	}

	const email = profile.email.trim().toLowerCase();
	const nama = (profile.name || email.split('@')[0]).slice(0, 80);

	// Cari berdasarkan google_id atau email (auto-link akun jika email sama)
	let existing = await db
		.prepare('SELECT id FROM users WHERE google_id = ? OR email = ?')
		.bind(profile.sub, email)
		.first<{ id: string }>();

	let userId: string;
	if (existing) {
		userId = existing.id;
		await db
			.prepare('UPDATE users SET google_id = ?, email_verified = 1 WHERE id = ?')
			.bind(profile.sub, userId)
			.run();
	} else {
		userId = `usr_${crypto.randomUUID()}`;
		await db
			.prepare(
				'INSERT INTO users (id, email, nama, password_hash, password_salt, email_verified, google_id) VALUES (?, ?, ?, ?, ?, 1, ?)'
			)
			.bind(userId, email, nama, '', '', profile.sub)
			.run();
	}

	await migrateGuestProgressToUser(db, locals.guestId, userId);
	await claimPendingSupporterTier(db, userId, email);
	await createSession(db, userId, cookies, url.protocol === 'https:');

	throw redirect(302, '/latihan');
};
