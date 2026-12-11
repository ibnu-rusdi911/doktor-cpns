<script lang="ts">
	import DailyLimitModal from '$lib/components/DailyLimitModal.svelte';
	import GuestGateModal from '$lib/components/GuestGateModal.svelte';
	import XRayHighlighter from '$lib/components/XRayHighlighter.svelte';
	import XRayPanel from '$lib/components/XRayPanel.svelte';
	import { quotaStore } from '$lib/stores/quota.svelte';
	import {
		DISTRACTOR_META,
		type ClientSoal,
		type DistractorType,
		type OptionKey,
		type XRayData
	} from '$lib/types/skd';

	let { data } = $props();

	interface AnswerResult {
		skor: number;
		isBest: boolean;
		tipe_pengecoh: DistractorType;
		displayKunci: OptionKey;
		displayBobotTkp: Record<OptionKey, number> | null;
		xray: XRayData;
		pembahasan_dasar: string | null;
		remainingFreeQuota: number | null;
		durasi_detik: number;
	}

	let questions = $state<ClientSoal[]>([]);
	let activeFilterKey = $state('');
	let currentIndex = $state(0);
	let selectedOption = $state<OptionKey | null>(null);
	let submitting = $state(false);
	let errorMsg = $state('');
	let xrayEnabled = $state(true);
	let showGate = $state(false);
	let showDailyGate = $state(false);
	let questionStartedAt = $state(Date.now());
	let elapsedSeconds = $state(0);
	let result = $state<AnswerResult | null>(null);
	let remainingQuota = $state<number | null>(null);
	let remainingDaily = $state<number | null>(null);
	let bookmarkedSet = $state<Set<string>>(new Set());

	$effect(() => {
		const nextKey = `${data.subtesFilter ?? 'ALL'}::${data.topikParam ?? ''}::${data.modeParam ?? ''}::${data.pengecohParam ?? ''}`;
		if (nextKey !== activeFilterKey) {
			activeFilterKey = nextKey;
			questions = data.questions;
			bookmarkedSet = new Set(data.bookmarkedIds ?? []);
			currentIndex = 0;
			selectedOption = null;
			result = null;
			errorMsg = '';
			showGate = data.isGuestLocked;
			showDailyGate = data.isDailyLocked;
			remainingQuota = data.remainingFreeQuota;
			remainingDaily = data.remainingDailyQuota;
			questionStartedAt = Date.now();
			elapsedSeconds = 0;
		}
	});

	$effect(() => {
		const timer = setInterval(() => {
			if (!result && !showGate && questions.length > 0) {
				elapsedSeconds = Math.floor((Date.now() - questionStartedAt) / 1000);
			}
		}, 1000);
		return () => clearInterval(timer);
	});

	const currentSoal = $derived(questions[currentIndex] ?? null);

	async function submitAnswer(opt: OptionKey) {
		if (!currentSoal || result || submitting) return;
		selectedOption = opt;
		submitting = true;
		errorMsg = '';
		const durasi = Math.max(1, Math.floor((Date.now() - questionStartedAt) / 1000));

		try {
			const res = await fetch('/api/latihan/answer', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					id_soal: currentSoal.id_soal,
					jawaban_dipilih: opt,
					optionMap: currentSoal.optionMap,
					durasi_detik: durasi,
					mode_xray_dipakai: xrayEnabled
				})
			});
			const payload = await res.json();

			if (res.status === 403 && payload.code === 'GUEST_LIMIT_REACHED') {
				showGate = true;
				selectedOption = null;
				return;
			}

			if (res.status === 403 && payload.code === 'DAILY_LIMIT_REACHED') {
				showDailyGate = true;
				selectedOption = null;
				return;
			}

			if (!res.ok) {
				errorMsg = payload.error || 'Gagal menyimpan jawaban. Coba lagi.';
				selectedOption = null;
				return;
			}

			result = { ...payload, durasi_detik: durasi };
			remainingQuota = payload.remainingFreeQuota;
			remainingDaily = payload.remainingDailyQuota;
			quotaStore.sync(payload.remainingFreeQuota);
		} catch {
			errorMsg = 'Koneksi ke server terputus. Coba klik jawaban sekali lagi.';
			selectedOption = null;
		} finally {
			submitting = false;
		}
	}

	function nextQuestion() {
		if (!data.user && remainingQuota !== null && remainingQuota <= 0) {
			showGate = true;
			return;
		}
		if (data.user && data.user.tier !== 'supporter' && remainingDaily !== null && remainingDaily <= 0) {
			showDailyGate = true;
			return;
		}
		if (currentIndex < questions.length - 1) {
			currentIndex++;
		} else {
			currentIndex = 0;
		}
		selectedOption = null;
		result = null;
		errorMsg = '';
		questionStartedAt = Date.now();
		elapsedSeconds = 0;
	}

	async function toggleBookmark() {
		if (!currentSoal) return;
		const id = currentSoal.id_soal;
		const res = await fetch('/api/bookmarks/toggle', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ id_soal: id })
		});
		if (!res.ok) return;
		const payload = await res.json();
		const next = new Set(bookmarkedSet);
		if (payload.bookmarked) next.add(id);
		else next.delete(id);
		bookmarkedSet = next;
	}

	function handleKeydown(e: KeyboardEvent) {
		const tag = (e.target as HTMLElement | null)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;
		if (showGate || showDailyGate || !currentSoal) return;

		const key = e.key.toUpperCase();
		if (!result && ['A', 'B', 'C', 'D', 'E'].includes(key)) {
			e.preventDefault();
			submitAnswer(key as OptionKey);
		} else if (result && (e.key === 'Enter' || e.key === 'ArrowRight')) {
			e.preventDefault();
			nextQuestion();
		} else if (key === 'X') {
			xrayEnabled = !xrayEnabled;
		} else if (key === 'B') {
			toggleBookmark();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<GuestGateModal open={showGate} />
<DailyLimitModal
	open={showDailyGate}
	userEmail={data.user?.email ?? ''}
	sociabuzzUrl={data.sociabuzzUrl}
	onClose={() => (showDailyGate = false)}
/>

<div class="space-y-5">
	<!-- Filter Bar -->
	<div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121820]">
		<div class="flex flex-wrap items-center gap-2">
			<span class="text-xs font-semibold text-slate-500 dark:text-slate-400">Subtes:</span>
			{#each [
				{ label: 'Semua', val: '' },
				{ label: 'TWK', val: 'TWK' },
				{ label: 'TIU', val: 'TIU' },
				{ label: 'TKP', val: 'TKP' }
			] as tab}
				{@const isActive = !data.modeParam && (data.subtesFilter ?? '') === tab.val}
				<a
					href={tab.val ? `/latihan?subtes=${tab.val}` : '/latihan'}
					class="rounded-lg px-3 py-1.5 text-xs font-bold transition {isActive
						? 'bg-slate-900 text-white dark:bg-teal-500 dark:text-slate-950'
						: 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'}"
				>
					{tab.label}
				</a>
			{/each}
			<a
				href="/latihan?mode=terapi"
				class="rounded-lg px-3 py-1.5 text-xs font-bold transition {data.modeParam === 'terapi'
					? 'bg-rose-600 text-white dark:bg-rose-500'
					: 'bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25'}"
			>
				Terapi Salah
			</a>
			<a
				href="/latihan?mode=bookmark"
				class="rounded-lg px-3 py-1.5 text-xs font-bold transition {data.modeParam === 'bookmark'
					? 'bg-amber-600 text-white dark:bg-amber-500 dark:text-slate-950'
					: 'bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:hover:bg-amber-500/25'}"
			>
				Tersimpan ({bookmarkedSet.size})
			</a>
			{#if data.pengecohParam && DISTRACTOR_META[data.pengecohParam as DistractorType]}
				<span class="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
					Jebakan: {DISTRACTOR_META[data.pengecohParam as DistractorType].label}
				</span>
			{/if}
			{#if data.topikParam}
				<span class="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300">
					Topik: {data.topikParam}
				</span>
			{/if}
		</div>

		<div class="flex items-center gap-3">
			{#if !data.user && remainingQuota !== null}
				<span class="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-xs font-semibold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
					Sisa Gratis: {remainingQuota}/{data.guestFreeLimit}
				</span>
			{/if}
			<label class="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
				<input type="checkbox" bind:checked={xrayEnabled} class="h-4 w-4 accent-teal-600 dark:accent-teal-500" />
				<span>Mode X-Ray</span>
			</label>
		</div>
	</div>

	{#if errorMsg}
		<div class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200">
			{errorMsg}
		</div>
	{/if}

	{#if !currentSoal}
		<div class="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#121820] dark:text-slate-400">
			Belum ada soal terverifikasi untuk filter ini. Jalankan seed D1 terlebih dahulu.
		</div>
	{:else}
		<div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:p-7 dark:border-slate-800 dark:bg-[#121820]">
			<!-- Question Header -->
			<div class="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3.5 dark:border-slate-800">
				<div class="flex flex-wrap items-center gap-2">
					<span class="rounded-md bg-teal-600/10 px-2.5 py-1 font-mono text-xs font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
						{currentSoal.subtes}
					</span>
					<span class="text-xs font-semibold text-slate-700 dark:text-slate-300">{currentSoal.topik_2026}</span>
					<span class="text-xs text-slate-300 dark:text-slate-600">•</span>
					<span class="font-mono text-xs text-slate-500 dark:text-slate-400">
						{currentIndex + 1} / {questions.length}
					</span>
				</div>
				<div class="flex items-center gap-3">
					<button
						type="button"
						onclick={toggleBookmark}
						class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition {bookmarkedSet.has(currentSoal.id_soal)
							? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300'
							: 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'}"
					>
						<span>{bookmarkedSet.has(currentSoal.id_soal) ? '★ Tersimpan' : '☆ Simpan'}</span>
					</button>
					<div class="flex items-center gap-2 font-mono text-xs font-semibold {currentSoal.subtes === 'TIU' && elapsedSeconds > 54 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300'}">
						<span>{elapsedSeconds} dtk</span>
						{#if currentSoal.subtes === 'TIU'}
							<span class="text-[11px] font-normal text-slate-400">(Target ≤ 54 dtk)</span>
						{/if}
					</div>
				</div>
			</div>

			<!-- Question Text -->
			<XRayHighlighter
				text={currentSoal.pertanyaan}
				keywords={result?.xray.kata_kunci ?? []}
				active={Boolean(result && xrayEnabled)}
			/>

			<!-- Optional Figural / Matriks 3x3 Image -->
			{#if currentSoal.gambar_url}
				<div class="my-5 flex justify-center rounded-xl border border-slate-200 bg-slate-900 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
					<img
						src={currentSoal.gambar_url}
						alt="Ilustrasi soal {currentSoal.id_soal}"
						class="max-h-72 w-auto rounded-lg"
					/>
				</div>
			{/if}

			<!-- Options A-E -->
			<div class="mt-6 space-y-2.5">
				{#each currentSoal.options as opt}
					{@const isSelected = selectedOption === opt.displayKey}
					{@const analisis = result?.xray.analisis_opsi.find((a) => a.opsi === opt.displayKey)}
					{@const isBest = result && result.displayKunci === opt.displayKey}
					{@const tkpScore = result?.displayBobotTkp?.[opt.displayKey]}

					<button
						type="button"
						disabled={Boolean(result) || submitting}
						onclick={() => submitAnswer(opt.displayKey)}
						class="w-full rounded-xl border p-4 text-left transition {result
							? isBest
								? 'border-emerald-500 bg-emerald-50/70 dark:border-emerald-500/60 dark:bg-emerald-500/10'
								: isSelected
									? 'border-rose-400 bg-rose-50/70 dark:border-rose-500/60 dark:bg-rose-500/10'
									: 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-[#0B0F14]/60'
							: 'border-slate-200 bg-white hover:border-teal-500 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0B0F14]/60 dark:hover:border-teal-500/60 dark:hover:bg-slate-900'}"
					>
						<div class="flex items-start gap-3">
							<span
								class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold {isBest
									? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950'
									: isSelected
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

								{#if result && xrayEnabled && analisis}
									{@const meta = DISTRACTOR_META[analisis.tipe_pengecoh]}
									<div class="rounded-lg border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-800 dark:bg-[#121820]">
										<div class="mb-1 flex flex-wrap items-center gap-2">
											<span class="rounded border px-2 py-0.5 text-[11px] font-bold {meta.badgeClass}">
												{meta.label}
											</span>
											{#if isSelected && !isBest}
												<span class="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
													← Pilihanmu (Tercatat di Diagnosa)
												</span>
											{/if}
										</div>
										<p class="text-slate-600 dark:text-slate-300">{analisis.alasan}</p>
									</div>
								{/if}
							</div>
						</div>
					</button>
				{/each}
			</div>

			<!-- Result Banner + X-Ray Panel -->
			{#if result}
				<div class="mt-6 space-y-4">
					<div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 {result.isBest
						? 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-500/35 dark:bg-emerald-500/10'
						: 'border-amber-200 bg-amber-50/80 dark:border-amber-500/35 dark:bg-amber-500/10'}">
						<div>
							<div class="text-sm font-bold {result.isBest ? 'text-emerald-900 dark:text-emerald-300' : 'text-amber-900 dark:text-amber-300'}">
								{result.isBest
									? `Tepat! Kamu meraih skor maksimal (+${result.skor})`
									: `Skor +${result.skor} — Terjebak pola: ${DISTRACTOR_META[result.tipe_pengecoh].label}`}
							</div>
							{#if result.pembahasan_dasar}
								<p class="mt-1 text-xs text-slate-600 dark:text-slate-300">{result.pembahasan_dasar}</p>
							{/if}
						</div>
						<button
							type="button"
							onclick={nextQuestion}
							class="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
						>
							Soal Berikutnya →
						</button>
					</div>

					{#if xrayEnabled}
						<XRayPanel
							subtes={currentSoal.subtes}
							xray={result.xray}
							userSeconds={result.durasi_detik}
						/>
					{/if}
				</div>
			{/if}

			<div class="mt-5 hidden items-center justify-end gap-3 border-t border-slate-100 pt-3 font-mono text-[11px] text-slate-400 md:flex dark:border-slate-800/70">
				<span>Shortcut: <kbd class="rounded border border-slate-300 px-1 dark:border-slate-700">A–E</kbd> Jawab</span>
				<span><kbd class="rounded border border-slate-300 px-1 dark:border-slate-700">Enter</kbd> / <kbd class="rounded border border-slate-300 px-1 dark:border-slate-700">→</kbd> Lanjut</span>
				<span><kbd class="rounded border border-slate-300 px-1 dark:border-slate-700">X</kbd> X-Ray</span>
				<span><kbd class="rounded border border-slate-300 px-1 dark:border-slate-700">B</kbd> Simpan</span>
			</div>
		</div>
	{/if}
</div>
