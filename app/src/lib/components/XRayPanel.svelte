<script lang="ts">
	import type { Subtes, XRayData } from '$lib/types/skd';

	let {
		subtes,
		xray,
		userSeconds = null
	}: {
		subtes: Subtes;
		xray: XRayData;
		userSeconds?: number | null;
	} = $props();
</script>

<div class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121820]">
	<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
		<div class="flex items-center gap-2.5">
			<span class="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 font-mono text-xs font-bold text-white dark:bg-teal-500 dark:text-slate-950">
				XR
			</span>
			<div>
				<h3 class="text-xs font-extrabold tracking-wider text-slate-900 uppercase dark:text-white">
					Resep Bedah Mode X-Ray
				</h3>
				<p class="text-[11px] text-slate-500 dark:text-slate-400">
					Diagnosa struktur psikometri & pola induk CAT BKN
				</p>
			</div>
		</div>
		{#if xray.perlu_review_manual}
			<span class="rounded-md border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
				Perlu Review Manual
			</span>
		{/if}
	</div>

	{#if subtes === 'TIU' && xray.jalur_kilat_tiu}
		<div class="grid gap-3 md:grid-cols-2">
			<div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
				<div class="mb-1.5 text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
					Cara Konsep Baku
				</div>
				<p class="text-sm leading-relaxed text-slate-700 dark:text-slate-200">{xray.jalur_kilat_tiu.cara_baku}</p>
			</div>
			<div class="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
				<div class="mb-1.5 flex items-center justify-between gap-2">
					<span class="text-[11px] font-bold tracking-wider text-emerald-800 uppercase dark:text-emerald-300">
						Jalur Kilat (Target ≤ 54 dtk)
					</span>
					<span class="rounded-md bg-emerald-600/15 px-2 py-0.5 font-mono text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
						~{xray.jalur_kilat_tiu.estimasi_detik} dtk
					</span>
				</div>
				<p class="text-sm leading-relaxed text-emerald-950 dark:text-emerald-100">{xray.jalur_kilat_tiu.trik_cepat}</p>
				{#if userSeconds !== null}
					<div class="mt-2.5 flex items-center gap-2 border-t border-emerald-200 pt-2 text-xs dark:border-emerald-500/20">
						<span class="text-slate-600 dark:text-slate-400">Waktumu:</span>
						<span class="font-mono font-bold {userSeconds <= 54 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}">
							{userSeconds} detik {userSeconds <= 54 ? '(Masuk target)' : '(Melebihi 54 dtk)'}
						</span>
					</div>
				{/if}
			</div>
		</div>
	{/if}

	{#if subtes === 'TKP' && xray.kalibrasi_tkp}
		<div class="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<span class="text-[11px] font-bold tracking-wider text-slate-600 uppercase dark:text-slate-300">
					Matriks Kalibrasi TKP (Anti-Faking Good)
				</span>
				<span class="rounded-md border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-800 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-200">
					{xray.kalibrasi_tkp.ranah_kompetensi}
				</span>
			</div>
			<div class="grid gap-3 md:grid-cols-2">
				<div class="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#121820]">
					<div class="mb-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">Pembeda Mikro Skor 5</div>
					<p class="text-sm text-slate-700 dark:text-slate-200">{xray.kalibrasi_tkp.pembeda_skor_5}</p>
				</div>
				<div class="rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#121820]">
					<div class="mb-1 text-xs font-bold text-rose-700 dark:text-rose-300">Jebakan Umum Skor 3–4</div>
					<p class="text-sm text-slate-700 dark:text-slate-200">{xray.kalibrasi_tkp.jebakan_umum}</p>
				</div>
			</div>
		</div>
	{/if}

	<div class="rounded-xl border border-teal-200 bg-teal-50/70 p-4 dark:border-teal-500/25 dark:bg-teal-500/10">
		<div class="mb-1 text-[11px] font-bold tracking-wider text-teal-800 uppercase dark:text-teal-300">
			Pola Prediksi Soal Isomorfik (AIG)
		</div>
		<p class="text-sm leading-relaxed text-teal-950 dark:text-teal-100">{xray.pola_prediksi}</p>
	</div>
</div>
