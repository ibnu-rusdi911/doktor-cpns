import type { Cookies } from '@sveltejs/kit';
import { SUPPORTER_MIN_AMOUNT } from '$lib/types/skd';

export const SESSION_COOKIE = 'skd_session';
export const GUEST_COOKIE = 'skd_guest';
export const OAUTH_STATE_COOKIE = 'skd_oauth_state';

const SESSION_DAYS = 14;
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

function bytesToHex(bytes: Uint8Array): string {
	return Array.from(bytes)
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}

function hexToBytes(hex: string): Uint8Array {
	const arr = new Uint8Array(hex.length / 2);
	for (let i = 0; i < arr.length; i++) {
		arr[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	}
	return arr;
}

export function isValidEmail(email: string): boolean {
	return email.length <= 254 && EMAIL_REGEX.test(email);
}

export function validatePasswordStrength(password: string): string | null {
	if (password.length < 8) return 'Kata sandi minimal 8 karakter.';
	if (password.length > 128) return 'Kata sandi maksimal 128 karakter.';
	if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
		return 'Kata sandi harus mengandung kombinasi huruf dan angka.';
	}
	return null;
}

export async function sha256Hex(input: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
	return bytesToHex(new Uint8Array(digest));
}

/**
 * Hash password menggunakan Web Crypto PBKDF2 (100% native Cloudflare Workers, 0 dependency).
 */
export async function hashPassword(
	password: string,
	existingSalt?: string
): Promise<{ hash: string; salt: string }> {
	const saltBytes = existingSalt
		? hexToBytes(existingSalt)
		: crypto.getRandomValues(new Uint8Array(16));
	const enc = new TextEncoder();

	const keyMaterial = await crypto.subtle.importKey(
		'raw',
		enc.encode(password),
		{ name: 'PBKDF2' },
		false,
		['deriveBits']
	);

	const derivedBits = await crypto.subtle.deriveBits(
		{
			name: 'PBKDF2',
			salt: saltBytes as BufferSource,
			iterations: 100000,
			hash: 'SHA-256'
		},
		keyMaterial,
		256
	);

	return {
		hash: bytesToHex(new Uint8Array(derivedBits)),
		salt: bytesToHex(saltBytes)
	};
}

export async function verifyPassword(
	password: string,
	storedHash: string,
	storedSalt: string
): Promise<boolean> {
	if (!storedHash || !storedSalt) return false;
	const { hash } = await hashPassword(password, storedSalt);
	if (hash.length !== storedHash.length) return false;
	let diff = 0;
	for (let i = 0; i < hash.length; i++) {
		diff |= hash.charCodeAt(i) ^ storedHash.charCodeAt(i);
	}
	return diff === 0;
}

export async function createSession(
	db: D1Database,
	userId: string,
	cookies: Cookies,
	isHttps = false
): Promise<string> {
	const token = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
	const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

	await db
		.prepare('INSERT INTO sessions (token, user_id, kedaluwarsa_pada) VALUES (?, ?, ?)')
		.bind(token, userId, expires.toISOString())
		.run();

	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: isHttps,
		maxAge: SESSION_DAYS * 24 * 60 * 60
	});

	return token;
}

export async function getSessionUser(db: D1Database, token: string) {
	const row = await db
		.prepare(
			`SELECT u.id, u.email, u.nama, u.role, u.tier, u.email_verified, u.diagnosa_reset_at, s.kedaluwarsa_pada
			 FROM sessions s
			 JOIN users u ON u.id = s.user_id
			 WHERE s.token = ?`
		)
		.bind(token)
		.first<{
			id: string;
			email: string;
			nama: string;
			role: string;
			tier: 'free' | 'supporter';
			email_verified: number;
			diagnosa_reset_at: string | null;
			kedaluwarsa_pada: string;
		}>();

	if (!row) return null;
	if (new Date(row.kedaluwarsa_pada).getTime() < Date.now()) {
		await db.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
		return null;
	}

	return {
		id: row.id,
		email: row.email,
		nama: row.nama,
		role: row.role,
		tier: row.tier === 'supporter' ? ('supporter' as const) : ('free' as const),
		emailVerified: Boolean(row.email_verified),
		diagnosaResetAt: row.diagnosa_reset_at ?? null
	};
}

/**
 * Jika pengguna sudah pernah support via SociaBuzz (>= SUPPORTER_MIN_AMOUNT) sebelum mendaftar,
 * otomatis naikkan tier akun barunya menjadi 'supporter'.
 */
export async function claimPendingSupporterTier(
	db: D1Database,
	userId: string,
	email: string,
	minAmount = SUPPORTER_MIN_AMOUNT
): Promise<boolean> {
	const normalized = email.trim().toLowerCase();
	const row = await db
		.prepare('SELECT COALESCE(SUM(amount_idr), 0) AS total FROM supporter_payments WHERE email = ?')
		.bind(normalized)
		.first<{ total: number }>();

	if (Number(row?.total ?? 0) >= minAmount) {
		await db
			.prepare("UPDATE users SET tier = 'supporter', supporter_since = COALESCE(supporter_since, datetime('now')) WHERE id = ?")
			.bind(userId)
			.run();
		return true;
	}
	return false;
}

export async function destroySession(db: D1Database, cookies: Cookies) {
	const token = cookies.get(SESSION_COOKIE);
	if (token) {
		await db.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
	}
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

export async function invalidateAllUserSessions(db: D1Database, userId: string) {
	await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run();
}

/**
 * Token sekali pakai (verifikasi email & reset password) — hanya hash SHA-256 yang disimpan di D1.
 */
export async function createAuthToken(
	db: D1Database,
	userId: string,
	type: 'verify_email' | 'reset_password',
	ttlMinutes = 30
): Promise<string> {
	const rawToken = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
	const tokenHash = await sha256Hex(rawToken);
	const expires = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();

	await db
		.prepare('DELETE FROM auth_tokens WHERE user_id = ? AND type = ?')
		.bind(userId, type)
		.run();

	await db
		.prepare('INSERT INTO auth_tokens (token_hash, user_id, type, kedaluwarsa_pada) VALUES (?, ?, ?, ?)')
		.bind(tokenHash, userId, type, expires)
		.run();

	return rawToken;
}

export async function consumeAuthToken(
	db: D1Database,
	rawToken: string,
	type: 'verify_email' | 'reset_password'
): Promise<string | null> {
	if (!rawToken || rawToken.length < 32) return null;
	const tokenHash = await sha256Hex(rawToken);

	const row = await db
		.prepare('SELECT user_id, kedaluwarsa_pada, dipakai FROM auth_tokens WHERE token_hash = ? AND type = ?')
		.bind(tokenHash, type)
		.first<{ user_id: string; kedaluwarsa_pada: string; dipakai: number }>();

	if (!row || row.dipakai === 1) return null;
	if (new Date(row.kedaluwarsa_pada).getTime() < Date.now()) {
		await db.prepare('DELETE FROM auth_tokens WHERE token_hash = ?').bind(tokenHash).run();
		return null;
	}

	await db.prepare('UPDATE auth_tokens SET dipakai = 1 WHERE token_hash = ?').bind(tokenHash).run();
	return row.user_id;
}

/**
 * Rate limiter berbasis D1 (aman untuk KV 1k writes/day limit).
 */
export async function checkRateLimit(
	db: D1Database,
	key: string,
	maxAttempts = 10,
	windowSeconds = 900
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
	const nowSec = Math.floor(Date.now() / 1000);
	const row = await db
		.prepare('SELECT attempts, window_start FROM rate_limits WHERE key = ?')
		.bind(key)
		.first<{ attempts: number; window_start: number }>();

	if (!row || nowSec - row.window_start >= windowSeconds) {
		await db
			.prepare(
				`INSERT INTO rate_limits (key, attempts, window_start) VALUES (?, 1, ?)
				 ON CONFLICT(key) DO UPDATE SET attempts = 1, window_start = excluded.window_start`
			)
			.bind(key, nowSec)
			.run();
		return { allowed: true, retryAfterSeconds: 0 };
	}

	if (row.attempts >= maxAttempts) {
		return {
			allowed: false,
			retryAfterSeconds: Math.max(1, windowSeconds - (nowSec - row.window_start))
		};
	}

	await db.prepare('UPDATE rate_limits SET attempts = attempts + 1 WHERE key = ?').bind(key).run();
	return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Pindahkan riwayat 10 soal gratis tamu ke akun yang baru daftar/login.
 */
export async function migrateGuestProgressToUser(db: D1Database, guestId: string, userId: string) {
	if (!guestId || !guestId.startsWith('guest:')) return;
	await db.batch([
		db.prepare('UPDATE sesi_ujian SET user_id = ? WHERE user_id = ?').bind(userId, guestId),
		db.prepare('UPDATE riwayat_jawaban SET user_id = ? WHERE user_id = ?').bind(userId, guestId),
		db
			.prepare(
				'INSERT OR IGNORE INTO bookmarks (user_id, id_soal, dibuat_pada) SELECT ?, id_soal, dibuat_pada FROM bookmarks WHERE user_id = ?'
			)
			.bind(userId, guestId),
		db.prepare('DELETE FROM bookmarks WHERE user_id = ?').bind(guestId)
	]);
}
