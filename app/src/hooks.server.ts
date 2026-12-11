import type { Handle } from '@sveltejs/kit';
import { getSessionUser, GUEST_COOKIE, SESSION_COOKIE } from '$lib/server/auth';
import { getGuestAnsweredCount, getUserTodayAnsweredCount } from '$lib/server/db';

export const handle: Handle = async ({ event, resolve }) => {
	const db = event.platform?.env?.DB;
	const isHttps = event.url.protocol === 'https:';

	// Ensure guest cookie exists
	let guestId = event.cookies.get(GUEST_COOKIE);
	if (!guestId || !guestId.startsWith('guest:')) {
		guestId = `guest:${crypto.randomUUID()}`;
		event.cookies.set(GUEST_COOKIE, guestId, {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: isHttps,
			maxAge: 60 * 60 * 24 * 30
		});
	}

	event.locals.guestId = guestId;
	event.locals.user = null;
	event.locals.guestAnsweredCount = 0;
	event.locals.dailyAnsweredCount = 0;

	if (db) {
		const sessionToken = event.cookies.get(SESSION_COOKIE);
		if (sessionToken) {
			try {
				event.locals.user = await getSessionUser(db, sessionToken);
			} catch (err) {
				console.error('[auth] Gagal memverifikasi sesi:', err instanceof Error ? err.message : 'unknown');
				event.locals.user = null;
			}
		}

		if (!event.locals.user) {
			try {
				event.locals.guestAnsweredCount = await getGuestAnsweredCount(db, guestId);
			} catch (err) {
				console.error('[quota] Gagal membaca kuota tamu:', err instanceof Error ? err.message : 'unknown');
				event.locals.guestAnsweredCount = 0;
			}
		} else if (event.locals.user.tier !== 'supporter') {
			try {
				event.locals.dailyAnsweredCount = await getUserTodayAnsweredCount(db, event.locals.user.id);
			} catch (err) {
				console.error('[quota] Gagal membaca kuota harian:', err instanceof Error ? err.message : 'unknown');
				event.locals.dailyAnsweredCount = 0;
			}
		}
	}

	event.locals.effectiveUserId = event.locals.user ? event.locals.user.id : guestId;

	// Origin check (anti-CSRF) untuk seluruh request mutasi kecuali server-to-server webhook
	const method = event.request.method.toUpperCase();
	const isWebhook = event.url.pathname.startsWith('/api/webhook/');
	if (!isWebhook && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
		const origin = event.request.headers.get('origin');
		if (origin && origin !== event.url.origin) {
			return new Response(JSON.stringify({ error: 'Invalid request origin.' }), {
				status: 403,
				headers: { 'Content-Type': 'application/json' }
			});
		}
	}

	const response = await resolve(event);
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
	response.headers.set(
		'Content-Security-Policy',
		"default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
	);
	return response;
};
