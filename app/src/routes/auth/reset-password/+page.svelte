<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const token = page.url.searchParams.get('token') ?? '';
	let password = $state('');
	let confirmPassword = $state('');
	let loading = $state(false);
	let errorMsg = $state('');
	let successMsg = $state('');

	async function handleReset(e: SubmitEvent) {
		e.preventDefault();
		errorMsg = '';

		if (!token) {
			errorMsg = 'Token reset tidak ditemukan.';
			return;
		}
		if (password !== confirmPassword) {
			errorMsg = 'Konfirmasi kata sandi tidak cocok.';
			return;
		}

		loading = true;
		try {
			const res = await fetch('/api/auth/reset-password', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ token, password })
			});
			const data = await res.json();
			if (!res.ok) {
				errorMsg = data.error || 'Gagal memperbarui kata sandi.';
				return;
			}
			successMsg = data.message;
			setTimeout(() => goto('/auth?mode=login'), 1800);
		} finally {
			loading = false;
		}
	}
</script>

<div class="mx-auto max-w-md py-8">
	<div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:p-8 dark:border-slate-800 dark:bg-[#121820]">
		<h1 class="text-xl font-extrabold text-slate-900 dark:text-white">Atur Ulang Kata Sandi</h1>
		<p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
			Masukkan kata sandi baru (minimal 8 karakter, kombinasi huruf dan angka).
		</p>

		{#if errorMsg}
			<div class="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200">
				{errorMsg}
			</div>
		{/if}

		{#if successMsg}
			<div class="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-200">
				{successMsg}
			</div>
		{:else}
			<form onsubmit={handleReset} class="mt-5 space-y-4">
				<div>
					<label for="pw" class="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Kata Sandi Baru</label>
					<input
						id="pw"
						type="password"
						required
						minlength="8"
						bind:value={password}
						class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-white dark:focus:border-teal-400"
					/>
				</div>
				<div>
					<label for="pw2" class="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Ulangi Kata Sandi</label>
					<input
						id="pw2"
						type="password"
						required
						minlength="8"
						bind:value={confirmPassword}
						class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-white dark:focus:border-teal-400"
					/>
				</div>
				<button
					type="submit"
					disabled={loading}
					class="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
				>
					{loading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
				</button>
			</form>
		{/if}
	</div>
</div>
