import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { sha256Hex } from '$lib/server/auth';
import { SUPPORTER_MIN_AMOUNT } from '$lib/types/skd';

function timingSafeEqual(a: string, b: string): boolean {
	if (a.length !== b.length) return false;
	let diff = 0;
	for (let i = 0; i < a.length; i++) {
		diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
	}
	return diff === 0;
}

/**
 * Webhook Callback dari SociaBuzz TRIBE.
 * Mendeteksi email supporter & nominal >= Rp 10.000 untuk mengaktifkan Akun Bebas (`tier = 'supporter'`).
 */
export const POST: RequestHandler = async ({ request, platform, url }) => {
	const db = platform?.env?.DB;
	const expectedToken = platform?.env?.SOCIABUZZ_WEBHOOK_TOKEN;

	if (!db) return json({ error: 'Database belum terhubung.' }, { status: 500 });
	if (!expectedToken) {
		return json({ error: 'SOCIABUZZ_WEBHOOK_TOKEN belum dikonfigurasi.' }, { status: 503 });
	}

	const rawText = await request.text();
	if (rawText.length > 65536) {
		return json({ error: 'Payload terlalu besar.' }, { status: 413 });
	}
	let payload: Record<string, unknown> = {};
	try {
		payload = JSON.parse(rawText || '{}');
	} catch {
		return json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
	}

	// Verifikasi token dari semua variasi header SociaBuzz, query ?token=..., atau field body `token`
	const authHeader = request.headers.get('authorization') || '';
	const bearerToken = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
	const receivedToken =
		request.headers.get('x-sociabuzz-token') ||
		request.headers.get('x-sociabuzz-webhook-token') ||
		request.headers.get('x-webhook-token') ||
		bearerToken ||
		url.searchParams.get('token') ||
		String(payload.token ?? '');

	if (!receivedToken || !timingSafeEqual(receivedToken.trim(), expectedToken.trim())) {
		return json({ error: 'Unauthorized webhook token.' }, { status: 401 });
	}

	const email = String(
		payload.email_supporter ?? payload.supporter_email ?? payload.email ?? ''
	)
		.trim()
		.toLowerCase();

	const amountRaw = Number(
		payload.amount_raw ?? payload.amount_settled ?? payload.amount ?? 0
	);
	const amountIdr = Number.isFinite(amountRaw) ? Math.round(amountRaw) : 0;

	const supporterName = String(payload.supporter ?? payload.supporter_name ?? '').trim().slice(0, 100);
	const message = String(payload.message ?? '').trim().slice(0, 500);
	const txId =
		String(payload.id ?? payload.transaction_id ?? '').trim() ||
		`sb_${(await sha256Hex(`${email}:${amountIdr}:${rawText}`)).slice(0, 24)}`;

	if (!email || !email.includes('@')) {
		return json({ ok: true, ignored: true, reason: 'email_supporter kosong' });
	}
	// Tolak nominal <= 0 agar tidak bisa memanipulasi / mengurangi total akumulasi support
	if (amountIdr <= 0) {
		return json({ ok: true, ignored: true, reason: 'nominal tidak valid (<= 0)' });
	}

	// Simpan catatan pembayaran secara idempoten (aman dari pengiriman ulang webhook)
	await db
		.prepare(
			`INSERT OR IGNORE INTO supporter_payments (tx_id, email, amount_idr, supporter_name, message, raw_payload_json)
			 VALUES (?, ?, ?, ?, ?, ?)`
		)
		.bind(txId, email, amountIdr, supporterName || null, message || null, rawText.slice(0, 4000))
		.run();

	// Cek total support kumulatif email tersebut >= Rp 10.000
	const totalRow = await db
		.prepare('SELECT COALESCE(SUM(amount_idr), 0) AS total FROM supporter_payments WHERE email = ?')
		.bind(email)
		.first<{ total: number }>();

	const totalSupported = Number(totalRow?.total ?? 0);
	let upgraded = false;

	if (totalSupported >= SUPPORTER_MIN_AMOUNT) {
		const res = await db
			.prepare(
				`UPDATE users
				 SET tier = 'supporter', supporter_since = COALESCE(supporter_since, datetime('now'))
				 WHERE email = ?`
			)
			.bind(email)
			.run();
		upgraded = Boolean((res.meta as { changes?: number })?.changes);
	}

	return json({
		ok: true,
		tx_id: txId,
		email,
		amount_idr: amountIdr,
		total_supported: totalSupported,
		qualified_supporter: totalSupported >= SUPPORTER_MIN_AMOUNT,
		account_upgraded_immediately: upgraded
	});
};
