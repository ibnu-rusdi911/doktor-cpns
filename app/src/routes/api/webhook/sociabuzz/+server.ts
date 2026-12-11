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

function parseAmountIdr(val: unknown): number {
	if (typeof val === 'number' && Number.isFinite(val)) return Math.round(val);
	if (typeof val === 'string') {
		const cleaned = val.replace(/[^0-9.-]/g, '');
		const parsed = Number(cleaned);
		if (Number.isFinite(parsed)) return Math.round(parsed);
	}
	return 0;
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
		console.error('[sociabuzz] Invalid JSON payload');
		return json({ error: 'Payload JSON tidak valid.' }, { status: 400 });
	}

	// Verifikasi token dari semua variasi header SociaBuzz (termasuk X-Callback-Token), query ?token=..., atau body.token
	const authHeader = request.headers.get('authorization') || '';
	const bearerToken = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
	const receivedToken =
		request.headers.get('x-callback-token') ||
		request.headers.get('x-sociabuzz-token') ||
		request.headers.get('x-sociabuzz-webhook-token') ||
		request.headers.get('x-webhook-token') ||
		bearerToken ||
		url.searchParams.get('token') ||
		String(payload.token ?? '');

	if (!receivedToken || !timingSafeEqual(receivedToken.trim(), expectedToken.trim())) {
		console.warn('[sociabuzz] 401 token mismatch', {
			hasToken: Boolean(receivedToken),
			headerKeys: [...request.headers.keys()].filter((k) => k.includes('token') || k.includes('socia') || k.includes('auth'))
		});
		return json({ error: 'Unauthorized webhook token.' }, { status: 401 });
	}

	// Dukung payload flat maupun nested (`payload.data.*`)
	const data = (payload.data && typeof payload.data === 'object' ? payload.data : {}) as Record<string, unknown>;
	const supporterObj = (data.supporter && typeof data.supporter === 'object' ? data.supporter : {}) as Record<string, unknown>;
	const supportObj = (data.support && typeof data.support === 'object' ? data.support : {}) as Record<string, unknown>;

	const message = String(payload.message ?? data.message ?? supportObj.message ?? '')
		.trim()
		.slice(0, 500);

	// Ambil email dari field resmi SociaBuzz; fallback ke email di dalam pesan dukungan jika kosong
	let email = String(
		payload.email_supporter ??
			payload.supporter_email ??
			payload.email ??
			data.email_supporter ??
			data.supporter_email ??
			data.email ??
			supporterObj.email ??
			''
	)
		.trim()
		.toLowerCase();

	if (!email || !email.includes('@')) {
		const emailMatch = message.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
		if (emailMatch) {
			email = emailMatch[0].toLowerCase();
		}
	}

	// Prioritaskan nominal kotor (`amount` / `amount_raw`) sebelum `amount_settled` (net setelah potongan fee 5% SociaBuzz),
	// agar dukungan Rp 10.000 tetap dihitung Rp 10.000 (bukan Rp 9.500).
	const amountIdr = parseAmountIdr(
		payload.amount ??
			payload.amount_raw ??
			data.amount ??
			data.amount_raw ??
			supportObj.amount ??
			payload.amount_settled ??
			data.amount_settled ??
			0
	);

	const supporterName = String(
		payload.supporter ??
			payload.supporter_name ??
			data.supporter_name ??
			supporterObj.name ??
			''
	)
		.trim()
		.slice(0, 100);

	// SociaBuzz dapat mengirim field `id` yang sama lintas transaksi (termasuk sama dengan Test Notifikasi).
	// Gabungkan `id` + `created_at` + `email` + `amountIdr` + `message` agar tetap idempoten untuk retry
	// event yang sama, namun tidak pernah bertabrakan antar transaksi berbeda.
	const rawId = String(payload.id ?? payload.transaction_id ?? data.id ?? data.transaction_id ?? '').trim();
	const createdAt = String(payload.created_at ?? data.created_at ?? '').trim();
	const txFingerprint = await sha256Hex(`${rawId}|${createdAt}|${email}|${amountIdr}|${message}`);
	const txId = rawId ? `sb_${rawId}_${txFingerprint.slice(0, 16)}` : `sb_${txFingerprint.slice(0, 24)}`;

	console.info('[sociabuzz] Webhook diterima', {
		txId,
		hasEmail: Boolean(email),
		amountIdr,
		topKeys: Object.keys(payload)
	});

	if (!email || !email.includes('@')) {
		return json({ ok: true, ignored: true, reason: 'email_supporter kosong' });
	}
	if (amountIdr <= 0) {
		return json({ ok: true, ignored: true, reason: 'nominal tidak valid (<= 0)' });
	}

	// Simpan catatan pembayaran secara idempoten (aman dari pengiriman ulang webhook)
	const insertRes = await db
		.prepare(
			`INSERT OR IGNORE INTO supporter_payments (tx_id, email, amount_idr, supporter_name, message, raw_payload_json)
			 VALUES (?, ?, ?, ?, ?, ?)`
		)
		.bind(txId, email, amountIdr, supporterName || null, message || null, rawText.slice(0, 4000))
		.run();
	const insertedRows = Number((insertRes.meta as { changes?: number })?.changes ?? 0);

	// Cek total support kumulatif email tersebut >= SUPPORTER_MIN_AMOUNT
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

	console.info('[sociabuzz] Webhook diproses', {
		txId,
		email,
		amountIdr,
		insertedRows,
		totalSupported,
		minAmount: SUPPORTER_MIN_AMOUNT,
		upgraded
	});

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
