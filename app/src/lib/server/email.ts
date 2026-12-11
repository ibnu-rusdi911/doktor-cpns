export function escapeHtml(input: string): string {
	return input
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

/**
 * Pengirim email transaksional (Verifikasi Email & Reset Password) via Resend API (Free Tier 3.000/bln).
 * Jika RESEND_API_KEY belum dikonfigurasi (misal lokal dev), URL dicatat ke log server.
 */
export async function sendTransactionalEmail(params: {
	env?: App.Platform['env'];
	to: string;
	subject: string;
	html: string;
	fallbackUrlForLog: string;
}): Promise<{ delivered: boolean; devMode: boolean }> {
	const apiKey = params.env?.RESEND_API_KEY;
	const from = params.env?.EMAIL_FROM || 'Doktor CPNS <onboarding@resend.dev>';

	if (!apiKey) {
		console.info(`[email-dev] (${params.to}) ${params.subject} -> ${params.fallbackUrlForLog}`);
		return { delivered: false, devMode: true };
	}

	const res = await fetch('https://api.resend.com/emails', {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			from,
			to: [params.to],
			subject: params.subject,
			html: params.html
		})
	});

	if (!res.ok) {
		const errText = await res.text().catch(() => '');
		console.error(`[email] Gagal kirim ke ${params.to}: HTTP ${res.status} ${errText}`);
		return { delivered: false, devMode: false };
	}

	return { delivered: true, devMode: false };
}
