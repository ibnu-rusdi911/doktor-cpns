<script lang="ts">
	import ShareScoreCard from '$lib/components/ShareScoreCard.svelte';
	import XRayHighlighter from '$lib/components/XRayHighlighter.svelte';
	import XRayPanel from '$lib/components/XRayPanel.svelte';
	import { DISTRACTOR_META, PASSING_GRADES_2026 } from '$lib/types/skd';

	let { data } = $props();
	let xrayEnabled = $state(true);
	let activeIdx = $state(0);

	const activeItem = $derived(data.items[activeIdx] ?? null);
	const totalScore = $derived(data.sesi.skor_twk + data.sesi.skor_tiu + data.sesi.skor_tkp);

	const subtesStats = $derived.by(() => {
		const counts = { TWK: 0, TIU: 0, TKP: 0 };
		for (const item of data.items) {
			counts[item.soal.subtes]++;
		}
		const targets = { TWK: 30, TIU: 35, TKP: 45 };
		const scores = {
			TWK: data.sesi.skor_twk,
			TIU: data.sesi.skor_tiu,
			TKP: data.sesi.skor_tkp
		};

		return (['TWK', 'TIU', 'TKP'] as const).map((s) => {
			const count = counts[s];
			const score = scores[s];
			const pg = PASSING_GRADES_2026[s];
			const isFull = count >= targets[s];
			const projected = count > 0 ? Math.round((score / count) * targets[s]) : 0;
			const evalScore = isFull ? score : projected;
			const passed = count > 0 && evalScore >= pg;
			return { subtes: s, count, score, pg, isFull, projected, passed, delta: evalScore - pg };
		});
	});

	const allPassed = $derived(
		subtesStats.filter((s) => s.count > 0).length > 0 &&
			subtesStats.filter((s) => s.count > 0).every((s) => s.passed)
	);

	const shareMetrics = $derived(
		subtesStats
			.filter((s) => s.count > 0)
			.map((s) => ({
				label: s.subtes,
				value: String(s.score),
				sub: s.isFull ? `PG ${s.pg} (${s.passed ? 'Lulus' : 'Belum'})` : `Proyeksi ${s.projected}`,
				passed: s.passed
			}))
	);
</script>

<div class="space-y-6">
	<!-- Summary Header -->
	<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:p-7 dark:border-slate-800 dark:bg-[#121820]">
		<div class="flex flex-wrap items-center justify-between gap-4">
			<div>
				<div class="text-xs font-bold tracking-wider text-teal-700 uppercase dark:text-teal-400">
					Review Sesi Simulasi CAT
				</div>
				<h1 class="mt-1 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
					Total Skor: {totalScore}
				</h1>
			</div>
			<div class="flex flex-wrap items-center gap-3">
				<label class="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-200">
					<input type="checkbox" bind:checked={xrayEnabled} class="h-4 w-4 accent-teal-600 dark:accent-teal-500" />
					<span>Mode X-Ray</span>
				</label>
				<a
					href="/analitik"
					class="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
				>
					Lihat Diagnosa →
				</a>
			</div>
		</div>

		<div class="mt-4 grid gap-3 sm:grid-cols-3">
			{#each subtesStats as st}
				<div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0B0F14]">
					<div class="flex items-center justify-between gap-2">
						<span class="text-xs font-bold text-slate-500 dark:text-slate-400">
							{st.subtes} <span class="font-mono font-normal">({st.count} soal)</span>
						</span>
						{#if st.count > 0}
							<span class="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase {st.passed
								? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
								: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'}">
								{st.isFull ? (st.passed ? 'Lulus PG' : 'Belum Lulus') : (st.passed ? 'Proyeksi Lulus' : 'Di Bawah PG')}
							</span>
						{/if}
					</div>
					<div class="mt-1 flex items-baseline gap-2">
						<span class="font-mono text-2xl font-extrabold text-slate-900 dark:text-white">{st.score}</span>
						{#if st.count > 0}
							<span class="font-mono text-[11px] text-slate-500 dark:text-slate-400">
								PG {st.pg} {!st.isFull ? `• Proyeksi ${st.projected}` : `(${st.delta >= 0 ? '+' : ''}${st.delta})`}
							</span>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	</div>

	<!-- Share Hasil Simulasi ke Socmed -->
	<ShareScoreCard
		mode="simulasi"
		title="Bagikan Nilai Simulasi CAT ke WA / IG Story!"
		headlineLabel="Total Skor Simulasi SKD"
		headlineValue={String(totalScore)}
		statusText={allPassed ? 'LULUS PASSING GRADE 2026' : 'TERUS LATIHAN • KEJAR PASSING GRADE'}
		statusPassed={allPassed}
		metrics={shareMetrics}
		userName={data.user?.nama ?? null}
	/>

	<!-- Number Selector -->
	<div class="flex flex-wrap gap-2">
		{#each data.items as item, idx}
			{@const isBest = item.tipe_pengecoh_terpilih === 'kunci_terbaik'}
			<button
				type="button"
				onclick={() => (activeIdx = idx)}
				class="h-9 min-w-9 rounded-lg px-2.5 font-mono text-xs font-bold transition {idx === activeIdx
					? 'bg-slate-900 text-white ring-2 ring-teal-500 dark:bg-teal-500 dark:text-slate-950'
					: isBest
						? 'border border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200'
						: 'border border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-200'}"
			>
				{idx + 1}
			</button>
		{/each}
	</div>

	<!-- Active Review Card -->
	{#if activeItem}
		<div class="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:p-7 dark:border-slate-800 dark:bg-[#121820]">
			<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
				<div class="flex items-center gap-2">
					<span class="rounded-md bg-teal-600/10 px-2.5 py-1 font-mono text-xs font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
						{activeItem.soal.subtes}
					</span>
					<span class="text-xs font-semibold text-slate-600 dark:text-slate-400">{activeItem.soal.topik_2026}</span>
				</div>
				<div class="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
					Skor: <span class="text-teal-700 dark:text-teal-300">+{activeItem.skor_diperoleh}</span> • {activeItem.durasi_detik} dtk
				</div>
			</div>

			<XRayHighlighter
				text={activeItem.soal.pertanyaan}
				keywords={activeItem.xray.kata_kunci}
				active={xrayEnabled}
			/>

			{#if activeItem.soal.gambar_url}
				<div class="flex justify-center rounded-xl border border-slate-200 bg-slate-900 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
					<img
						src={activeItem.soal.gambar_url}
						alt="Ilustrasi soal {activeItem.soal.id_soal}"
						class="max-h-72 w-auto rounded-lg"
					/>
				</div>
			{/if}

			<div class="space-y-2.5">
				{#each activeItem.soal.options as opt}
					{@const isBest = activeItem.displayKunci === opt.displayKey}
					{@const isUser = activeItem.displayUserAnswer === opt.displayKey}
					{@const analisis = activeItem.xray.analisis_opsi.find((a) => a.opsi === opt.displayKey)}
					{@const tkpScore = activeItem.displayBobotTkp?.[opt.displayKey]}

					<div
						class="rounded-xl border p-4 {isBest
							? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-500/60 dark:bg-emerald-500/10'
							: isUser
								? 'border-rose-400 bg-rose-50/70 dark:border-rose-500/60 dark:bg-rose-500/10'
								: 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-[#0B0F14]/60'}"
					>
						<div class="flex items-start gap-3">
							<span
								class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold {isBest
									? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
									: isUser
										? 'bg-rose-600 text-white dark:bg-rose-500'
										: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}"
							>
								{opt.displayKey}
							</span>
							<div class="flex-1 space-y-2">
								<div class="flex flex-wrap items-center justify-between gap-2">
									{#if opt.text}
										<span class="text-sm text-slate-800 dark:text-slate-100">{opt.text}</span>
									{/if}
									{#if tkpScore !== undefined}
										<span class="rounded-md bg-violet-100 px-2 py-0.5 font-mono text-xs font-bold text-violet-800 dark:bg-violet-500/20 dark:text-violet-200">
											Skor {tkpScore}
										</span>
									{/if}
								</div>
								{#if opt.imageUrl}
									<div class="inline-flex rounded-xl border border-slate-200 bg-slate-900 p-2 dark:border-slate-800">
										<img
											src={opt.imageUrl}
											alt="Opsi {opt.displayKey}"
											class="h-24 w-24 object-contain"
										/>
									</div>
								{/if}
								{#if xrayEnabled && analisis}
									{@const meta = DISTRACTOR_META[analisis.tipe_pengecoh]}
									<div class="rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-[#121820]">
										<div class="mb-1 flex flex-wrap items-center gap-2">
											<span class="rounded border px-2 py-0.5 text-[11px] font-bold {meta.badgeClass}">
												{meta.label}
											</span>
											{#if isUser && !isBest}
												<span class="text-[11px] font-semibold text-rose-700 dark:text-rose-300">← Pilihanmu</span>
											{/if}
										</div>
										<p class="text-slate-600 dark:text-slate-300">{analisis.alasan}</p>
									</div>
								{/if}
							</div>
						</div>
					</div>
				{/each}
			</div>

			{#if xrayEnabled}
				<XRayPanel
					subtes={activeItem.soal.subtes}
					xray={activeItem.xray}
					userSeconds={activeItem.durasi_detik}
				/>
			{/if}
		</div>
	{/if}
</div>
