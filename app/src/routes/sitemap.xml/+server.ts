import type { RequestHandler } from './$types';

const PUBLIC_PATHS = [
	{ path: '/', priority: '1.0', changefreq: 'weekly' },
	{ path: '/panduan', priority: '0.9', changefreq: 'monthly' },
	{ path: '/paket', priority: '0.8', changefreq: 'monthly' },
	{ path: '/tentang', priority: '0.7', changefreq: 'monthly' },
	{ path: '/privacy', priority: '0.4', changefreq: 'yearly' },
	{ path: '/terms', priority: '0.4', changefreq: 'yearly' }
];

export const GET: RequestHandler = async ({ url }) => {
	const origin = url.origin;
	const today = new Date().toISOString().slice(0, 10);

	const urls = PUBLIC_PATHS.map(
		(item) => `  <url>
    <loc>${origin}${item.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${item.changefreq}</changefreq>
    <priority>${item.priority}</priority>
  </url>`
	).join('\n');

	const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=3600'
		}
	});
};
