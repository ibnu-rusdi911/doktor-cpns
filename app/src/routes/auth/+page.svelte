<script lang="ts">
	import { goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';

	let { data } = $props();

	let mode = $state<'login' | 'register' | 'forgot'>(
		page.url.searchParams.get('mode') === 'register'
			? 'register'
			: page.url.searchParams.get('mode') === 'forgot'
				? 'forgot'
				: 'login'
	);
	let nama = $state('');
	let email = $state('');
	let password = $state('');
	let loading = $state(false);
	let errorMsg = $state('');
	let infoMsg = $state('');
	let devActionUrl = $state('');

	const OAUTH_ERRORS: Record<string, string> = {
		google_not_configured: 'Google Login belum dikonfigurasi di environment ini (GOOGLE_CLIENT_ID belum diisi).',
		google_state_invalid: 'Sesi login Google kedaluwarsa. Silakan coba lagi.',
		google_token_failed: 'Gagal memverifikasi otorisasi Google.',
		google_profile_failed: 'Gagal mengambil profil akun Google.',
		google_email_unverified: 'Email pada akun Google kamu belum terverifikasi.'
	};

	$effect(() => {
		if (data.oauthError && OAUTH_ERRORS[data.oauthError]) {
			errorMsg = OAUTH_ERRORS[data.oauthError];
		}
	});

	async function submitForm(e: SubmitEvent) {
		e.preventDefault();
		loading = true;
		errorMsg = '';
		infoMsg = '';
		devActionUrl = '';

		try {
			if (mode === 'forgot') {
				const res = await fetch('/api/auth/forgot-password', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ email })
				});
				const payload = await res.json();
				if (!res.ok) {
					errorMsg = payload.error || 'Gagal mengirim permintaan reset.';
					return;
				}
				infoMsg = payload.message;
				if (payload.devResetUrl) devActionUrl = payload.devResetUrl;
				return;
			}

			const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
			const payload = mode === 'register' ? { nama, email, password } : { email, password };

			const res = await fetch(endpoint, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
			const result = await res.json();

			if (!res.ok) {
				errorMsg = result.error || 'Terjadi kesalahan. Coba lagi.';
				return;
			}

			await invalidateAll();
			await goto('/latihan');
		} catch {
			errorMsg = 'Gagal menghubungi server.';
		} finally {
			loading = false;
		}
	}
</script>

<div class="mx-auto max-w-md py-6">
	<div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:p-8 dark:border-slate-800 dark:bg-[#121820]">
		<div class="mb-6 text-center">
			<h1 class="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
				{mode === 'register'
					? 'Daftar Akun Doktor CPNS'
					: mode === 'forgot'
						? 'Lupa Kata Sandi'
						: 'Masuk ke Doktor CPNS'}
			</h1>
			<p class="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
				Buka akses penuh modul CPNS 2026 & simpan rekam diagnosa psikometrimu.
			</p>
		</div>

		{#if mode !== 'forgot'}
			<div class="mb-5 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold dark:border-slate-800 dark:bg-[#0B0F14]">
				<button
					type="button"
					onclick={() => {
						mode = 'login';
						errorMsg = '';
						infoMsg = '';
					}}
					class="rounded-lg py-2 transition {mode === 'login'
						? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
						: 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}"
				>
					Masuk
				</button>
				<button
					type="button"
					onclick={() => {
						mode = 'register';
						errorMsg = '';
						infoMsg = '';
					}}
					class="rounded-lg py-2 transition {mode === 'register'
						? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
						: 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'}"
				>
					Daftar Gratis
				</button>
			</div>

			<a
				href="/api/auth/google"
				class="mb-5 flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
			>
				<svg class="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
					<path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.2-1.5 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.7 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z" />
				</svg>
				<span>Lanjutkan dengan Google</span>
			</a>

			<div class="relative mb-5 flex items-center">
				<div class="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
				<span class="mx-3 shrink text-[11px] font-semibold text-slate-400 uppercase dark:text-slate-500">atau email</span>
				<div class="flex-grow border-t border-slate-200 dark:border-slate-800"></div>
			</div>
		{/if}

		{#if errorMsg}
			<div class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/35 dark:bg-rose-500/15 dark:text-rose-200">
				{errorMsg}
			</div>
		{/if}

		{#if infoMsg}
			<div class="mb-4 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200">
				<p>{infoMsg}</p>
				{#if devActionUrl}
					<p class="border-t border-emerald-200 pt-2 dark:border-emerald-500/30">
						<span class="font-bold">[Mode Dev Lokal]</span> Klik tautan langsung:
						<a href={devActionUrl} class="block break-all font-semibold text-teal-700 underline dark:text-teal-300">
							{devActionUrl}
						</a>
					</p>
				{/if}
			</div>
		{/if}

		<form onsubmit={submitForm} class="space-y-4">
			{#if mode === 'register'}
				<div>
					<label for="nama" class="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Nama Lengkap</label>
					<input
						id="nama"
						type="text"
						required
						minlength="2"
						maxlength="80"
						bind:value={nama}
						placeholder="Contoh: Budi Santoso"
						class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-white dark:placeholder-slate-500 dark:focus:border-teal-400"
					/>
				</div>
			{/if}

			<div>
				<label for="email" class="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">Email</label>
				<input
					id="email"
					type="email"
					required
					autocomplete="email"
					bind:value={email}
					placeholder="nama@email.com"
					class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-white dark:placeholder-slate-500 dark:focus:border-teal-400"
				/>
			</div>

			{#if mode !== 'forgot'}
				<div>
					<div class="mb-1 flex items-center justify-between">
						<label for="password" class="block text-xs font-semibold text-slate-700 dark:text-slate-300">Kata Sandi</label>
						{#if mode === 'login'}
							<button
								type="button"
								onclick={() => {
									mode = 'forgot';
									errorMsg = '';
									infoMsg = '';
								}}
								class="text-[11px] font-semibold text-teal-700 hover:underline dark:text-teal-400"
							>
								Lupa kata sandi?
							</button>
						{/if}
					</div>
					<input
						id="password"
						type="password"
						required
						minlength="8"
						autocomplete={mode === 'register' ? 'new-password' : 'current-password'}
						bind:value={password}
						placeholder="Min. 8 karakter (huruf & angka)"
						class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-white dark:placeholder-slate-500 dark:focus:border-teal-400"
					/>
				</div>
			{/if}

			<button
				type="submit"
				disabled={loading}
				class="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-60 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
			>
				{loading
					? 'Memproses...'
					: mode === 'register'
						? 'Buat Akun & Buka Modul Full'
						: mode === 'forgot'
							? 'Kirim Tautan Reset Sandi'
							: 'Masuk Sekarang'}
			</button>
		</form>

		{#if mode === 'forgot'}
			<button
				type="button"
				onclick={() => {
					mode = 'login';
					errorMsg = '';
					infoMsg = '';
				}}
				class="mt-4 w-full text-center text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
			>
				← Kembali ke halaman Masuk
			</button>
		{:else}
			<p class="mt-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
				Riwayat 10 soal gratis dari sesi tamu otomatis dipindahkan ke akunmu.
			</p>
		{/if}
	</div>
</div>
