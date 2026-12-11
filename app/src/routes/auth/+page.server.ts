import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ platform, url }) => {
	return {
		googleEnabled: Boolean(platform?.env?.GOOGLE_CLIENT_ID && platform?.env?.GOOGLE_CLIENT_SECRET),
		oauthError: url.searchParams.get('error')
	};
};
