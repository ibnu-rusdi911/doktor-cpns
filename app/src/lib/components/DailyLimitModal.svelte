<script lang="ts">
	import { LOGIN_DAILY_LIMIT, SUPPORTER_MIN_AMOUNT } from '$lib/types/skd';

	let {
		open = false,
		userEmail = '',
		sociabuzzUrl = 'https://sociabuzz.com',
		onClose
	}: {
		open: boolean;
		userEmail?: string;
		sociabuzzUrl?: string;
		onClose?: () => void;
	} = $props();
</script>

{#if open}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
		aria-labelledby="daily-gate-title"
	>
		<div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#121820]">
			<div class="mb-3 inline-flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
				Kuota 1 Modul Harian ({LOGIN_DAILY_LIMIT} Soal) Tercapai
			</div>
			<h2 id="daily-gate-title" class="text-xl font-extrabold text-slate-900 dark:text-white">
				Lanjut Tanpa Batas dengan Akun Bebas
			</h2>
			<p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
				Kuota gratis harian akun login ({LOGIN_DAILY_LIMIT} soal/hari) akan di-reset otomatis pukul
				<strong>00:00 WIB</strong>. Ingin langsung lanjut tanpa batas hari ini juga?
			</p>
			<div class="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-xs text-teal-900 dark:border-teal-500/25 dark:bg-teal-500/10 dark:text-teal-200">
				Support minimal <strong>Rp {SUPPORTER_MIN_AMOUNT.toLocaleString('id-ID')}</strong> via SociaBuzz
				menggunakan email akunmu
				{#if userEmail}
					(<strong class="font-mono">{userEmail}</strong>)
				{/if}
				— akun otomatis aktif menjadi <strong>Akun Bebas (Unlimited)</strong>!
			</div>
			<div class="mt-5 flex flex-col gap-2.5 sm:flex-row">
				<a
					href={sociabuzzUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-center text-sm font-bold text-white transition hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
				>
					Support via SociaBuzz
				</a>
				<a
					href="/paket"
					class="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
				>
					Lihat Detail Paket
				</a>
			</div>
			{#if onClose}
				<button
					type="button"
					onclick={onClose}
					class="mt-3 w-full text-center text-xs font-medium text-slate-500 hover:underline dark:text-slate-400"
				>
					Tutup
				</button>
			{/if}
		</div>
	</div>
{/if}
