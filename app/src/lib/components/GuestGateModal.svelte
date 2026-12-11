<script lang="ts">
	import { GUEST_FREE_LIMIT } from '$lib/types/skd';

	let { open = false }: { open: boolean } = $props();
</script>

{#if open}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
		aria-labelledby="gate-title"
	>
		<div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#121820]">
			<div class="mb-3 inline-flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
				Kuota Gratis {GUEST_FREE_LIMIT} Soal Tercapai
			</div>
			<h2 id="gate-title" class="text-xl font-extrabold text-slate-900 dark:text-white">
				Buka Akses Modul Penuh Doktor CPNS
			</h2>
			<p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
				Kamu sudah menyelesaikan <strong>{GUEST_FREE_LIMIT} soal gratis</strong>. Daftar atau masuk
				dengan akun gratis (bisa pakai Google) untuk membuka seluruh modul soal CPNS 2026 dan
				<strong>Diagnosa Kelemahan Psikometri</strong>.
			</p>
			<div class="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900 dark:border-teal-500/25 dark:bg-teal-500/10 dark:text-teal-200">
				Riwayat 10 jawaban dan profil pengecoh dari sesi tamu otomatis dipindahkan ke akun barumu.
			</div>
			<div class="mt-5 flex flex-col gap-2.5 sm:flex-row">
				<a
					href="/auth?mode=register"
					class="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-center text-sm font-bold text-white transition hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
				>
					Daftar Gratis
				</a>
				<a
					href="/auth?mode=login"
					class="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
				>
					Masuk Akun
				</a>
			</div>
		</div>
	</div>
{/if}
