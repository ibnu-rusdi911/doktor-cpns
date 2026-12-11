import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { OAUTH_STATE_COOKIE } from '$lib/server/auth';

export const GET: RequestHandler = async ({ platform, cookies, url }) => {
	const clientId = platform?.env?.GOOGLE_CLIENT_ID;
	if (!clientId) {
		throw redirect(302, '/auth?error=google_not_configured');
	}

	const state = crypto.randomUUID();
	cookies.set(OAUTH_STATE_COOKIE, state, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		maxAge: 600
	});

	const redirectUri = `${url.origin}/api/auth/google/callback`;
	const params = new URLSearchParams({
		client_id: clientId,
		redirect_uri: redirectUri,
		response_type: 'code',
		scope: 'openid email profile',
		state,
		prompt: 'select_account'
	});

	throw redirect(302, `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
};
