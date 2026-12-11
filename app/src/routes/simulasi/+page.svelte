<script lang="ts">
	import { goto } from '$app/navigation';
	import DailyLimitModal from '$lib/components/DailyLimitModal.svelte';
	import GuestGateModal from '$lib/components/GuestGateModal.svelte';
	import type { ClientSoal, OptionKey, Subtes } from '$lib/types/skd';

	let { data } = $props();

	let phase = $state<'lobby' | 'exam'>('lobby');
	let selectedSubtes = $state<Subtes | 'ALL'>('ALL');
	let loading = $state(false);
	let errorMsg = $state('');
	let showGate = $state(false);
	let showDailyGate = $state(false);

	let sesiId = $state('');
	let questions = $state<ClientSoal[]>([]);
	let currentIndex = $state(0);
	let remainingSeconds = $state(0);
	let answers = $state<Record<string, OptionKey>>({});
	let raguRagu = $state<Record<string, boolean>>({});
	let durations = $state<Record<string, number>>({});
	let questionEnteredAt = $state(Date.now());
	let submitting = $state(false);

	$effect(() => {
		if (phase !== 'exam' || questions.length === 0) return;
		const timer = setInterval(() => {
			if (remainingSeconds > 0) {
				remainingSeconds--;
			} else if (!submitting) {
				submitExam();
			}
		}, 1000);
		return () => clearInterval(timer);
	});

	const currentSoal = $derived(questions[currentIndex] ?? null);
	const answeredCount = $derived(Object.keys(answers).length);

	function formatTime(sec: number): string {
		const m = Math.floor(sec / 60);
		const s = sec % 60;
		return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
	}

	function recordTimeOnCurrent() {
		if (!currentSoal) return;
		const delta = Math.max(0, Math.floor((Date.now() - questionEnteredAt) / 1000));
		durations[currentSoal.id_soal] = (durations[currentSoal.id_soal] ?? 0) + delta;
		questionEnteredAt = Date.now();
	}

	function goToQuestion(idx: number) {
		recordTimeOnCurrent();
		currentIndex = idx;
	}

	async function startSimulation() {
		loading = true;
		errorMsg = '';
		try {
			const res = await fetch('/api/simulasi/start', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ subtes: selectedSubtes === 'ALL' ? null : selectedSubtes })
			});
			const payload = await res.json();

			if (res.status === 403 && payload.code === 'GUEST_LIMIT_REACHED') {
				showGate = true;
				return;
			}
			if (res.status === 403 && payload.code === 'DAILY_LIMIT_REACHED') {
				showDailyGate = true;
				return;
			}
			if (!res.ok) {
				errorMsg = payload.error || 'Gagal memulai simulasi.';
				return;
			}

			sesiId = payload.sesiId;
			questions = payload.questions;
			remainingSeconds = payload.durationSeconds;
			currentIndex = 0;
			answers = {};
			raguRagu = {};
			durations = {};
			questionEnteredAt = Date.now();
			phase = 'exam';
		} finally {
			loading = false;
		}
	}

	async function submitExam() {
		if (submitting) return;
		recordTimeOnCurrent();
		submitting = true;

		try {
			const formattedAnswers = Object.entries(answers).map(([id_soal, jawaban_dipilih]) => ({
				id_soal,
				jawaban_dipilih,
				durasi_detik: Math.max(1, durations[id_soal] ?? 5)
			}));

			const res = await fetch('/api/simulasi/submit', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ sesiId, answers: formattedAnswers })
			});
			const payload = await res.json();
			if (res.ok && payload.sesiId) {
				await goto(`/review/${payload.sesiId}`);
			} else {
				errorMsg = payload.error || 'Gagal mengirim jawaban.';
			}
		} finally {
			submitting = false;
		}
	}

	function handleExamKeydown(e: KeyboardEvent) {
		if (phase !== 'exam' || !currentSoal || submitting) return;
		const tag = (e.target as HTMLElement | null)?.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) return;

		const key = e.key.toUpperCase();
		if (['A', 'B', 'C', 'D', 'E'].includes(key)) {
			e.preventDefault();
			answers[currentSoal.id_soal] = key as OptionKey;
		} else if (e.key === 'ArrowRight' && currentIndex < questions.length - 1) {
			e.preventDefault();
			goToQuestion(currentIndex + 1);
		} else if (e.key === 'ArrowLeft' && currentIndex > 0) {
			e.preventDefault();
			goToQuestion(currentIndex - 1);
		} else if (key === 'R') {
			e.preventDefault();
			raguRagu[currentSoal.id_soal] = !raguRagu[currentSoal.id_soal];
		}
	}
</script>

<svelte:window onkeydown={handleExamKeydown} />

<GuestGateModal open={showGate} />
<DailyLimitModal
	open={showDailyGate}
	userEmail={data.user?.email ?? ''}
	sociabuzzUrl={data.sociabuzzUrl}
	onClose={() => (showDailyGate = false)}
/>

{#if phase === 'lobby'}
	<div class="mx-auto max-w-2xl space-y-6 py-4">
		<div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:p-8 dark:border-slate-800 dark:bg-[#121820]">
			<div class="inline-flex items-center gap-2 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 uppercase dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300">
				Simulasi CAT BKN 2026
			</div>
			<h1 class="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl dark:text-white">
				Uji ketahanan waktu tanpa bantuan X-Ray.
			</h1>
			<p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
				Urutan soal dan posisi opsi A–E diacak otomatis setiap sesi. Setelah kamu menyelesaikan ujian,
				seluruh jawaban langsung dibedah pada halaman <strong>Review Mode X-Ray</strong>.
			</p>

			{#if !data.user}
				<div class="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
					<strong>Mode Tamu:</strong> Sisa kuota gratismu <strong class="font-mono">{data.remainingFreeQuota} soal</strong>.
					Simulasi dibatasi sesuai sisa kuota.
					<a href="/auth?mode=register" class="font-bold underline">Daftar gratis</a> untuk membuka 1 modul penuh.
				</div>
			{/if}

			<div class="mt-6 space-y-3">
				<div class="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
					Pilih Paket Simulasi
				</div>
				<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
					{#each [
						{ id: 'ALL', label: 'SKD Full', desc: 'TWK + TIU + TKP' },
						{ id: 'TWK', label: 'TWK', desc: 'Wawasan Kebangsaan' },
						{ id: 'TIU', label: 'TIU', desc: 'Intelegensi Umum' },
						{ id: 'TKP', label: 'TKP', desc: 'Karakteristik Pribadi' }
					] as pkg}
						<button
							type="button"
							onclick={() => (selectedSubtes = pkg.id as Subtes | 'ALL')}
							class="rounded-xl border p-3 text-left transition {selectedSubtes === pkg.id
								? 'border-teal-600 bg-teal-50 text-slate-900 dark:border-teal-500 dark:bg-teal-500/15 dark:text-white'
								: 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B0F14] dark:text-slate-300 dark:hover:border-slate-700'}"
						>
							<div class="text-sm font-bold">{pkg.label}</div>
							<div class="text-[11px] text-slate-500 dark:text-slate-400">{pkg.desc}</div>
						</button>
					{/each}
				</div>
			</div>

			{#if errorMsg}
				<div class="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200">
					{errorMsg}
				</div>
			{/if}

			<button
				type="button"
				disabled={loading}
				onclick={startSimulation}
				class="mt-6 w-full rounded-xl bg-slate-900 py-3.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
			>
				{loading ? 'Menyiapkan Paket Acak...' : 'Mulai Simulasi Sekarang'}
			</button>
		</div>
	</div>
{:else if currentSoal}
	<div class="grid gap-5 lg:grid-cols-[1fr_280px]">
		<!-- Main Exam Card -->
		<div class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:p-7 dark:border-slate-800 dark:bg-[#121820]">
			<div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3.5 dark:border-slate-800">
				<div class="flex items-center gap-2">
					<span class="rounded-md bg-teal-600/10 px-2.5 py-1 font-mono text-xs font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
						{currentSoal.subtes}
					</span>
					<span class="text-xs text-slate-500 dark:text-slate-400">
						Nomor <strong class="font-mono text-slate-900 dark:text-white">{currentIndex + 1}</strong> dari {questions.length}
					</span>
				</div>
				<div class="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-sm font-bold {remainingSeconds < 120 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-teal-300'} dark:border-slate-700 dark:bg-[#0B0F14]">
					{formatTime(remainingSeconds)}
				</div>
			</div>

			<p class="text-base leading-relaxed text-slate-900 md:text-[17px] md:leading-[1.7] dark:text-slate-100">
				{currentSoal.pertanyaan}
			</p>

			{#if currentSoal.gambar_url}
				<div class="flex justify-center rounded-xl border border-slate-200 bg-slate-900 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
					<img
						src={currentSoal.gambar_url}
						alt="Ilustrasi soal {currentSoal.id_soal}"
						class="max-h-72 w-auto rounded-lg"
					/>
				</div>
			{/if}

			<div class="space-y-2.5 pt-2">
				{#each currentSoal.options as opt}
					{@const isSelected = answers[currentSoal.id_soal] === opt.displayKey}
					<button
						type="button"
						onclick={() => (answers[currentSoal.id_soal] = opt.displayKey)}
						class="flex w-full items-start gap-3 rounded-xl border p-4 text-left transition {isSelected
							? 'border-teal-600 bg-teal-50/70 dark:border-teal-500 dark:bg-teal-500/15'
							: 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B0F14]/60 dark:hover:border-slate-700'}"
					>
						<span
							class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold {isSelected
								? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
								: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}"
						>
							{opt.displayKey}
						</span>
						<div class="flex-1 space-y-2">
							{#if opt.text}
								<span class="block text-sm text-slate-800 dark:text-slate-100">{opt.text}</span>
							{/if}
							{#if opt.imageUrl}
								<div class="inline-flex rounded-xl border border-slate-200 bg-slate-900 p-2 dark:border-slate-800">
									<img
										src={opt.imageUrl}
										alt="Opsi {opt.displayKey}"
										class="h-24 w-24 object-contain"
									/>
								</div>
							{/if}
						</div>
					</button>
				{/each}
			</div>

			<div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
				<button
					type="button"
					disabled={currentIndex === 0}
					onclick={() => goToQuestion(currentIndex - 1)}
					class="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
				>
					← Sebelumnya
				</button>

				<button
					type="button"
					onclick={() => (raguRagu[currentSoal.id_soal] = !raguRagu[currentSoal.id_soal])}
					class="rounded-xl border px-4 py-2 text-xs font-semibold transition {raguRagu[currentSoal.id_soal]
						? 'border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
						: 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'}"
				>
					{raguRagu[currentSoal.id_soal] ? 'Ditandai Ragu-Ragu' : 'Tandai Ragu-Ragu'}
				</button>

				{#if currentIndex < questions.length - 1}
					<button
						type="button"
						onclick={() => goToQuestion(currentIndex + 1)}
						class="rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
					>
						Selanjutnya →
					</button>
				{:else}
					<button
						type="button"
						disabled={submitting}
						onclick={submitExam}
						class="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500 dark:bg-emerald-500 dark:text-slate-950"
					>
						{submitting ? 'Menilai...' : 'Selesai & Lihat X-Ray'}
					</button>
				{/if}
			</div>
			<div class="hidden items-center justify-end gap-3 border-t border-slate-100 pt-3 font-mono text-[11px] text-slate-400 md:flex dark:border-slate-800/70">
				<span>Shortcut CAT: <kbd class="rounded border border-slate-300 px-1 dark:border-slate-700">A–E</kbd> Pilih</span>
				<span><kbd class="rounded border border-slate-300 px-1 dark:border-slate-700">←</kbd> / <kbd class="rounded border border-slate-300 px-1 dark:border-slate-700">→</kbd> Pindah</span>
				<span><kbd class="rounded border border-slate-300 px-1 dark:border-slate-700">R</kbd> Ragu-Ragu</span>
			</div>
		</div>

		<!-- Sidebar Navigator -->
		<aside class="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121820]">
			<div class="flex items-center justify-between">
				<h2 class="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">Navigasi Soal</h2>
				<span class="font-mono text-xs text-slate-500 dark:text-slate-400">{answeredCount}/{questions.length}</span>
			</div>

			<div class="grid grid-cols-5 gap-2">
				{#each questions as q, idx}
					{@const isCurrent = idx === currentIndex}
					{@const isAnswered = Boolean(answers[q.id_soal])}
					{@const isRagu = Boolean(raguRagu[q.id_soal])}
					<button
						type="button"
						onclick={() => goToQuestion(idx)}
						class="h-9 rounded-lg font-mono text-xs font-bold transition {isCurrent
							? 'bg-slate-900 text-white ring-2 ring-teal-500 dark:bg-teal-500 dark:text-slate-950'
							: isRagu
								? 'border border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-200'
								: isAnswered
									? 'border border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-200'
									: 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'}"
					>
						{idx + 1}
					</button>
				{/each}
			</div>

			<button
				type="button"
				disabled={submitting}
				onclick={submitExam}
				class="w-full rounded-xl border border-emerald-300 bg-emerald-50 py-2.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
			>
				{submitting ? 'Menyimpan...' : 'Selesai Ujian & Bedah X-Ray'}
			</button>
		</aside>
	</div>
{/if}
