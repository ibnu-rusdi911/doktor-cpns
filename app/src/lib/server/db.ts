import type { DistractorType, SoalRow, Subtes } from '$lib/types/skd';

const KV_SOAL_CACHE_KEY = 'verified_soal_bank_v1';
const MEMORY_CACHE_TTL_MS = 60_000; // L1 in-isolate cache 60 dtk (hemat D1/KV saat trafik ramai)

let memorySoalCache: { data: SoalRow[]; expiresAt: number } | null = null;

/**
 * Ambil seluruh soal terverifikasi (L1 in-memory 60s -> L2 KV cache -> L3 D1).
 */
export async function getVerifiedSoalBank(
	db: D1Database,
	kv?: KVNamespace,
	subtesFilter?: Subtes | null
): Promise<SoalRow[]> {
	let allSoal: SoalRow[] | null = null;

	if (memorySoalCache && Date.now() < memorySoalCache.expiresAt) {
		allSoal = memorySoalCache.data;
	}

	if (!allSoal) {
		// Cek jumlah soal verified di D1 agar cache KV otomatis segar saat ada seed baru
		const countRow = await db
			.prepare("SELECT COUNT(*) AS total FROM soal_skd WHERE status_kurasi = 'verified'")
			.first<{ total: number }>();
		const dbTotal = Number(countRow?.total ?? 0);

		if (kv && dbTotal > 0) {
			try {
				const cached = await kv.get<SoalRow[]>(KV_SOAL_CACHE_KEY, 'json');
				if (cached && cached.length === dbTotal) {
					allSoal = cached;
				}
			} catch {
				// Fallback to D1 if KV unavailable locally
			}
		}

		if (!allSoal) {
			const { results } = await db
				.prepare("SELECT * FROM soal_skd WHERE status_kurasi = 'verified' ORDER BY id_soal ASC")
				.all<SoalRow>();
			allSoal = results ?? [];

			if (kv && allSoal.length > 0) {
				try {
					await kv.put(KV_SOAL_CACHE_KEY, JSON.stringify(allSoal), { expirationTtl: 3600 });
				} catch {
					// Ignore KV write errors in local dev
				}
			}
		}

		if (allSoal.length > 0) {
			memorySoalCache = { data: allSoal, expiresAt: Date.now() + MEMORY_CACHE_TTL_MS };
		}
	}

	if (subtesFilter) {
		return allSoal.filter((s) => s.subtes === subtesFilter);
	}
	return allSoal;
}

export async function getGuestAnsweredCount(db: D1Database, guestId: string): Promise<number> {
	const row = await db
		.prepare('SELECT COUNT(*) as total FROM riwayat_jawaban WHERE user_id = ?')
		.bind(guestId)
		.first<{ total: number }>();
	return Number(row?.total ?? 0);
}

/**
 * Hitung jumlah soal yang dijawab akun login pada hari ini (reset tiap pukul 00:00 WIB / UTC+7).
 */
export async function getUserTodayAnsweredCount(db: D1Database, userId: string): Promise<number> {
	const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
	const wibMidnightUtc = new Date(
		Date.UTC(nowWib.getUTCFullYear(), nowWib.getUTCMonth(), nowWib.getUTCDate()) - 7 * 60 * 60 * 1000
	);
	const sqliteUtcStart = wibMidnightUtc.toISOString().slice(0, 19).replace('T', ' ');

	const row = await db
		.prepare('SELECT COUNT(*) as total FROM riwayat_jawaban WHERE user_id = ? AND dijawab_pada >= ?')
		.bind(userId, sqliteUtcStart)
		.first<{ total: number }>();
	return Number(row?.total ?? 0);
}

export interface AnalitikResult {
	totalDijawab: number;
	totalBenarAtauSkor5: number;
	rataDurasiTiu: number | null;
	pengecohTerbanyak: Array<{
		tipe_pengecoh: DistractorType;
		jumlah: number;
		subtes_contoh: string;
	}>;
	perSubtes: Array<{
		subtes: Subtes;
		dijawab: number;
		rata_skor: number;
		rata_durasi: number;
	}>;
	perTopik: Array<{
		topik_2026: string;
		subtes: Subtes;
		dijawab: number;
		skor_total: number;
		terjebak: number;
	}>;
	riwayatSesi: Array<{
		id_sesi: string;
		mode: string;
		subtes_filter: string | null;
		mulai_pada: string;
		skor_twk: number;
		skor_tiu: number;
		skor_tkp: number;
		status: string;
	}>;
}

export async function getBookmarkedSoalIds(db: D1Database, userId: string): Promise<string[]> {
	const { results } = await db
		.prepare('SELECT id_soal FROM bookmarks WHERE user_id = ? ORDER BY dibuat_pada DESC')
		.bind(userId)
		.all<{ id_soal: string }>();
	return (results ?? []).map((r) => r.id_soal);
}

export async function getAnsweredSoalIds(
	db: D1Database,
	userId: string,
	resetAt?: string | null
): Promise<string[]> {
	const query = resetAt
		? 'SELECT DISTINCT id_soal FROM riwayat_jawaban WHERE user_id = ? AND dijawab_pada >= ?'
		: 'SELECT DISTINCT id_soal FROM riwayat_jawaban WHERE user_id = ?';
	const stmt = resetAt
		? db.prepare(query).bind(userId, resetAt)
		: db.prepare(query).bind(userId);
	const { results } = await stmt.all<{ id_soal: string }>();
	return (results ?? []).map((r) => r.id_soal);
}

export async function getMissedSoalIds(
	db: D1Database,
	userId: string,
	pengecohFilter?: string | null,
	resetSince?: string | null
): Promise<string[]> {
	const since = resetSince || '1970-01-01 00:00:00';
	if (pengecohFilter) {
		const { results } = await db
			.prepare(
				`SELECT DISTINCT id_soal FROM riwayat_jawaban
				 WHERE user_id = ? AND tipe_pengecoh_terpilih = ? AND dijawab_pada >= ?
				 ORDER BY dijawab_pada DESC`
			)
			.bind(userId, pengecohFilter, since)
			.all<{ id_soal: string }>();
		return (results ?? []).map((r) => r.id_soal);
	}

	const { results } = await db
		.prepare(
			`SELECT DISTINCT id_soal FROM riwayat_jawaban
			 WHERE user_id = ? AND tipe_pengecoh_terpilih != 'kunci_terbaik' AND dijawab_pada >= ?
			 ORDER BY dijawab_pada DESC`
		)
		.bind(userId, since)
		.all<{ id_soal: string }>();
	return (results ?? []).map((r) => r.id_soal);
}

export async function getAnalitikUser(
	db: D1Database,
	userId: string,
	resetSince?: string | null
): Promise<AnalitikResult> {
	const since = resetSince || '1970-01-01 00:00:00';

	const summaryRow = await db
		.prepare(
			`SELECT
				COUNT(*) as total_dijawab,
				SUM(CASE WHEN tipe_pengecoh_terpilih = 'kunci_terbaik' THEN 1 ELSE 0 END) as total_best
			 FROM riwayat_jawaban
			 WHERE user_id = ? AND dijawab_pada >= ?`
		)
		.bind(userId, since)
		.first<{ total_dijawab: number; total_best: number }>();

	const pengecohRows = await db
		.prepare(
			`SELECT
				r.tipe_pengecoh_terpilih as tipe_pengecoh,
				COUNT(*) as jumlah,
				GROUP_CONCAT(DISTINCT s.subtes) as subtes_contoh
			 FROM riwayat_jawaban r
			 JOIN soal_skd s ON s.id_soal = r.id_soal
			 WHERE r.user_id = ? AND r.dijawab_pada >= ? AND r.tipe_pengecoh_terpilih != 'kunci_terbaik'
			 GROUP BY r.tipe_pengecoh_terpilih
			 ORDER BY jumlah DESC
			 LIMIT 6`
		)
		.bind(userId, since)
		.all<{ tipe_pengecoh: DistractorType; jumlah: number; subtes_contoh: string }>();

	const subtesRows = await db
		.prepare(
			`SELECT
				s.subtes,
				COUNT(*) as dijawab,
				ROUND(AVG(r.skor_diperoleh), 2) as rata_skor,
				ROUND(AVG(r.durasi_detik), 1) as rata_durasi
			 FROM riwayat_jawaban r
			 JOIN soal_skd s ON s.id_soal = r.id_soal
			 WHERE r.user_id = ? AND r.dijawab_pada >= ?
			 GROUP BY s.subtes`
		)
		.bind(userId, since)
		.all<{ subtes: Subtes; dijawab: number; rata_skor: number; rata_durasi: number }>();

	const topikRows = await db
		.prepare(
			`SELECT
				s.topik_2026,
				s.subtes,
				COUNT(*) as dijawab,
				SUM(r.skor_diperoleh) as skor_total,
				SUM(CASE WHEN r.tipe_pengecoh_terpilih != 'kunci_terbaik' THEN 1 ELSE 0 END) as terjebak
			 FROM riwayat_jawaban r
			 JOIN soal_skd s ON s.id_soal = r.id_soal
			 WHERE r.user_id = ? AND r.dijawab_pada >= ?
			 GROUP BY s.topik_2026, s.subtes
			 ORDER BY terjebak DESC, dijawab DESC`
		)
		.bind(userId, since)
		.all<{ topik_2026: string; subtes: Subtes; dijawab: number; skor_total: number; terjebak: number }>();

	const sesiRows = await db
		.prepare(
			`SELECT id_sesi, mode, subtes_filter, mulai_pada, skor_twk, skor_tiu, skor_tkp, status
			 FROM sesi_ujian
			 WHERE user_id = ? AND mulai_pada >= ?
			 ORDER BY mulai_pada DESC
			 LIMIT 10`
		)
		.bind(userId, since)
		.all<{
			id_sesi: string;
			mode: string;
			subtes_filter: string | null;
			mulai_pada: string;
			skor_twk: number;
			skor_tiu: number;
			skor_tkp: number;
			status: string;
		}>();

	const tiuStats = (subtesRows.results ?? []).find((s) => s.subtes === 'TIU');

	return {
		totalDijawab: Number(summaryRow?.total_dijawab ?? 0),
		totalBenarAtauSkor5: Number(summaryRow?.total_best ?? 0),
		rataDurasiTiu: tiuStats ? Number(tiuStats.rata_durasi) : null,
		pengecohTerbanyak: pengecohRows.results ?? [],
		perSubtes: subtesRows.results ?? [],
		perTopik: topikRows.results ?? [],
		riwayatSesi: sesiRows.results ?? []
	};
}
