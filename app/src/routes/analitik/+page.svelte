<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import ShareScoreCard from '$lib/components/ShareScoreCard.svelte';
	import { DISTRACTOR_META } from '$lib/types/skd';

	let { data } = $props();
	let showResetConfirm = $state(false);
	let resetting = $state(false);

	const a = $derived(data.analitik);
	const akurasi = $derived(
		a.totalDijawab > 0 ? Math.round((a.totalBenarAtauSkor5 / a.totalDijawab) * 100) : 0
	);
	const maxTrap = $derived(
		a.pengecohTerbanyak.length > 0 ? Math.max(...a.pengecohTerbanyak.map((p) => p.jumlah)) : 1
	);

	async function confirmResetDiagnosa() {
		resetting = true;
		try {
			const res = await fetch('/api/analitik/reset', { method: 'POST' });
			if (res.ok) {
				showResetConfirm = false;
				await invalidateAll();
			}
		} finally {
			resetting = false;
		}
	}
</script>

{#if showResetConfirm}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
		aria-labelledby="reset-title"
	>
		<div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#121820]">
			<h2 id="reset-title" class="text-lg font-extrabold text-slate-900 dark:text-white">
				Reset Rekam Diagnosa?
			</h2>
			<p class="mt-2 text-sm text-slate-600 dark:text-slate-300">
				Seluruh grafik kelemahan pengecoh, rekap topik, dan riwayat sesi pada dashboard ini akan
				dimulai ulang dari <strong>0</strong> agar kamu punya <em>baseline</em> terbaru.
			</p>
			<p class="mt-2 text-xs text-slate-500 dark:text-slate-400">
				Catatan: Kuota harian 1 modul dan bookmark soal tersimpan tidak ikut ter-reset.
			</p>
			<div class="mt-5 flex justify-end gap-2.5">
				<button
					type="button"
					onclick={() => (showResetConfirm = false)}
					class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
				>
					Batal
				</button>
				<button
					type="button"
					disabled={resetting}
					onclick={confirmResetDiagnosa}
					class="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-60"
				>
					{resetting ? 'Mereset...' : 'Ya, Reset Diagnosa'}
				</button>
			</div>
		</div>
	</div>
{/if}

<div class="space-y-6">
	<div class="flex flex-wrap items-end justify-between gap-3">
		<div>
			<div class="text-xs font-bold tracking-wider text-teal-700 uppercase dark:text-teal-400">
				Rekam Medis Psikometri
			</div>
			<h1 class="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl dark:text-white">
				Diagnosa Kelemahan Pengecoh
			</h1>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			{#if data.user && a.totalDijawab > 0}
				<button
					type="button"
					onclick={() => (showResetConfirm = true)}
					class="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:text-rose-700 dark:border-slate-700 dark:bg-[#121820] dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:text-rose-300"
				>
					Reset Diagnosa
				</button>
			{/if}
			{#if a.pengecohTerbanyak.length > 0}
				<a
					href="/latihan?mode=terapi"
					class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-800 transition hover:bg-rose-100 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200"
				>
					Terapi Soal Salah
				</a>
			{/if}
			<a
				href="/latihan"
				class="rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
			>
				Lanjut Latihan X-Ray →
			</a>
		</div>
	</div>

	{#if a.totalDijawab === 0}
		<div class="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs dark:border-slate-800 dark:bg-[#121820]">
			<p class="text-base font-bold text-slate-900 dark:text-white">Belum ada rekam latihan tercatat.</p>
			<p class="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
				Kerjakan beberapa soal di Latihan X-Ray atau Simulasi CAT agar Doktor CPNS dapat memetakan pola
				pengecoh yang paling sering menjebakmu.
			</p>
			<a
				href="/latihan"
				class="mt-5 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white dark:bg-teal-500 dark:text-slate-950"
			>
				Mulai Latihan Sekarang
			</a>
		</div>
	{:else}
		<!-- Headline Metrics -->
		<div class="grid gap-4 sm:grid-cols-3">
			<div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121820]">
				<div class="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
					Total Soal Dijawab
				</div>
				<div class="mt-1.5 font-mono text-3xl font-bold text-slate-900 dark:text-white">{a.totalDijawab}</div>
				<div class="mt-1 text-xs text-slate-500 dark:text-slate-400">
					{a.totalBenarAtauSkor5} tepat / skor 5 TKP
				</div>
			</div>

			<div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121820]">
				<div class="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
					Akurasi Kunci / Skor 5
				</div>
				<div class="mt-1.5 font-mono text-3xl font-bold {akurasi >= 70 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}">
					{akurasi}%
				</div>
				<div class="mt-1 text-xs text-slate-500 dark:text-slate-400">Target penguasaan pola ≥ 80%</div>
			</div>

			<div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121820]">
				<div class="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
					Kecepatan Rata-Rata TIU
				</div>
				<div class="mt-1.5 font-mono text-3xl font-bold {a.rataDurasiTiu !== null && a.rataDurasiTiu <= 54 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">
					{a.rataDurasiTiu !== null ? `${a.rataDurasiTiu} dtk` : '—'}
				</div>
				<div class="mt-1 text-xs text-slate-500 dark:text-slate-400">Target CAT BKN: ≤ 54 detik/soal</div>
			</div>
		</div>

		<!-- Share Rapor Persiapan -->
		<ShareScoreCard
			mode="analitik"
			title="Bagikan Rapor Persiapan CPNS 2026-mu!"
			headlineLabel="Akurasi Kunci / Skor 5"
			headlineValue={`${akurasi}%`}
			statusText={akurasi >= 75 ? 'SIAP TEMPUR SKD 2026' : 'SEDANG PROGRES LATIHAN'}
			statusPassed={akurasi >= 75}
			metrics={[
				{ label: 'Soal Dijawab', value: String(a.totalDijawab), sub: `${a.totalBenarAtauSkor5} tepat` },
				{ label: 'Akurasi', value: `${akurasi}%`, sub: 'Target ≥ 80%', passed: akurasi >= 75 },
				{
					label: 'Pace TIU',
					value: a.rataDurasiTiu !== null ? `${a.rataDurasiTiu}s` : '—',
					sub: 'Target ≤ 54 dtk',
					passed: a.rataDurasiTiu !== null ? a.rataDurasiTiu <= 54 : undefined
				}
			]}
			userName={data.user?.nama ?? null}
		/>

		<!-- Top Distractor Traps -->
		<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:p-6 dark:border-slate-800 dark:bg-[#121820]">
			<div class="mb-4">
				<h2 class="text-base font-bold text-slate-900 dark:text-white">
					Pola Pengecoh yang Paling Sering Menjebakmu
				</h2>
				<p class="text-xs text-slate-500 dark:text-slate-400">
					Diurutkan berdasarkan frekuensi kesalahan dari taksonomi psikometri CAT BKN
				</p>
			</div>

			{#if a.pengecohTerbanyak.length === 0}
				<div class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
					Bagus sekali — sejauh ini kamu belum terjebak pengecoh apa pun.
				</div>
			{:else}
				<div class="space-y-3">
					{#each a.pengecohTerbanyak as item}
						{@const meta = DISTRACTOR_META[item.tipe_pengecoh]}
						{@const pct = Math.max(12, Math.round((item.jumlah / maxTrap) * 100))}
						<div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<div class="flex items-center gap-2">
									<span class="rounded border px-2 py-0.5 text-xs font-bold {meta.badgeClass}">
										{meta.label}
									</span>
									<span class="text-xs text-slate-500 dark:text-slate-400">Subtes: {item.subtes_contoh}</span>
								</div>
								<span class="font-mono text-sm font-bold text-rose-700 dark:text-rose-300">{item.jumlah}× terjebak</span>
							</div>
							<div class="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
								<div class="h-full rounded-full bg-rose-500 dark:bg-rose-400" style="width: {pct}%"></div>
							</div>
							<div class="mt-2 flex flex-wrap items-center justify-between gap-2">
								<p class="text-xs text-slate-600 dark:text-slate-400">{meta.desc}</p>
								<a
									href="/latihan?mode=terapi&pengecoh={item.tipe_pengecoh}"
									class="shrink-0 text-xs font-bold text-teal-700 hover:underline dark:text-teal-400"
								>
									Terapi Jebakan Ini →
								</a>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>

		<!-- Breakdown Per Topik & Riwayat Sesi -->
		<div class="grid gap-5 lg:grid-cols-2">
			<div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121820]">
				<h2 class="mb-3 text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
					Rekap per Topik 2026
				</h2>
				<div class="space-y-2">
					{#each a.perTopik as t}
						<div class="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-[#0B0F14]">
							<div>
								<span class="mr-1.5 rounded bg-teal-600/10 px-1.5 py-0.5 font-mono font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
									{t.subtes}
								</span>
								<span class="font-semibold text-slate-800 dark:text-slate-200">{t.topik_2026}</span>
							</div>
							<div class="flex items-center gap-3">
								<span class="font-mono text-slate-500 dark:text-slate-400">{t.dijawab}</span>
								{#if t.terjebak > 0}
									<span class="font-bold text-rose-600 dark:text-rose-300">{t.terjebak} jebakan</span>
								{:else}
									<span class="font-bold text-emerald-600 dark:text-emerald-300">Bersih</span>
								{/if}
								<a
									href="/latihan?subtes={t.subtes}&topik={encodeURIComponent(t.topik_2026)}"
									class="font-semibold text-teal-700 hover:underline dark:text-teal-400"
								>
									Latih
								</a>
							</div>
						</div>
					{/each}
				</div>
			</div>

			<div class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121820]">
				<h2 class="mb-3 text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
					Riwayat Simulasi CAT
				</h2>
				{#if a.riwayatSesi.length === 0}
					<p class="text-xs text-slate-500 dark:text-slate-400">Belum ada sesi simulasi CAT yang diselesaikan.</p>
				{:else}
					<div class="space-y-2">
						{#each a.riwayatSesi as s}
							<a
								href="/review/{s.id_sesi}"
								class="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs transition hover:border-teal-500 dark:border-slate-800 dark:bg-[#0B0F14] dark:hover:border-teal-500/50"
							>
								<div>
									<div class="font-bold text-slate-900 dark:text-slate-200">
										Simulasi {s.subtes_filter ?? 'SKD Full'}
									</div>
									<div class="font-mono text-[11px] text-slate-500">{s.mulai_pada}</div>
								</div>
								<div class="text-right">
									<div class="font-mono font-bold text-teal-700 dark:text-teal-300">
										Total: {s.skor_twk + s.skor_tiu + s.skor_tkp}
									</div>
									<div class="font-mono text-[11px] text-slate-500 dark:text-slate-400">
										TWK {s.skor_twk} • TIU {s.skor_tiu} • TKP {s.skor_tkp}
									</div>
								</div>
							</a>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	{/if}
</div>
