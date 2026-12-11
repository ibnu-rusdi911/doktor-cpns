<script lang="ts">
	let { data } = $props();

	const currentTier = $derived(
		!data.user ? 'guest' : data.user.tier === 'supporter' ? 'supporter' : 'free'
	);
</script>

<div class="space-y-8">
	<div class="max-w-2xl">
		<div class="text-xs font-bold tracking-wider text-teal-700 uppercase dark:text-teal-400">
			Paket Akses Doktor CPNS
		</div>
		<h1 class="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl dark:text-white">
			Belajar gratis setiap hari, atau buka akses tanpa batas.
		</h1>
		<p class="mt-2 text-sm text-slate-600 dark:text-slate-400">
			Tidak ada langganan bulanan yang ribet. Cukup support pengembangan Doktor CPNS satu kali mulai
			<strong>Rp {data.supporterMinAmount.toLocaleString('id-ID')}</strong> via SociaBuzz untuk
			mengaktifkan <strong>Akun Bebas</strong> secara otomatis.
		</p>
	</div>

	<div class="grid gap-5 lg:grid-cols-3">
		<!-- Tier 1: Tamu -->
		<div class="flex flex-col justify-between rounded-2xl border p-6 {currentTier === 'guest'
			? 'border-slate-400 bg-white dark:border-slate-600 dark:bg-[#121820]'
			: 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121820]'}">
			<div>
				<div class="flex items-center justify-between">
					<span class="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
						Paket 01
					</span>
					{#if currentTier === 'guest'}
						<span class="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
							Aktif Saat Ini
						</span>
					{/if}
				</div>
				<h2 class="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">Tamu (Free)</h2>
				<div class="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white">Rp 0</div>
				<p class="mt-1 text-xs text-slate-500 dark:text-slate-400">Langsung coba tanpa perlu mendaftar.</p>

				<ul class="mt-5 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
					<li class="flex items-start gap-2">
						<span class="font-bold text-teal-600 dark:text-teal-400">✓</span>
						<span><strong>{data.guestFreeLimit} pertanyaan gratis</strong> (TWK, TIU, TKP)</span>
					</li>
					<li class="flex items-start gap-2">
						<span class="font-bold text-teal-600 dark:text-teal-400">✓</span>
						<span>Akses Mode X-Ray Pola & Highlight Kata Kunci</span>
					</li>
					<li class="flex items-start gap-2">
						<span class="font-bold text-teal-600 dark:text-teal-400">✓</span>
						<span>Progres otomatis tersimpan saat daftar akun</span>
					</li>
				</ul>
			</div>

			<a
				href="/latihan"
				class="mt-6 block w-full rounded-xl border border-slate-300 bg-white py-2.5 text-center text-sm font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
			>
				Coba Latihan
			</a>
		</div>

		<!-- Tier 2: Akun Login (1 Modul / Hari) -->
		<div class="flex flex-col justify-between rounded-2xl border p-6 {currentTier === 'free'
			? 'border-teal-500 bg-white dark:border-teal-500/60 dark:bg-[#121820]'
			: 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#121820]'}">
			<div>
				<div class="flex items-center justify-between">
					<span class="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
						Paket 02
					</span>
					{#if currentTier === 'free'}
						<span class="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
							Aktif Saat Ini
						</span>
					{/if}
				</div>
				<h2 class="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">Akun Login</h2>
				<div class="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white">Gratis</div>
				<p class="mt-1 text-xs text-slate-500 dark:text-slate-400">Daftar dengan Email atau Google Login.</p>

				<ul class="mt-5 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
					<li class="flex items-start gap-2">
						<span class="font-bold text-teal-600 dark:text-teal-400">✓</span>
						<span><strong>1 modul penuh per hari ({data.loginDailyLimit} soal/hari)</strong></span>
					</li>
					<li class="flex items-start gap-2">
						<span class="font-bold text-teal-600 dark:text-teal-400">✓</span>
						<span>Reset kuota otomatis setiap pukul 00:00 WIB</span>
					</li>
					<li class="flex items-start gap-2">
						<span class="font-bold text-teal-600 dark:text-teal-400">✓</span>
						<span>Simulasi CAT + Review X-Ray + Diagnosa Psikometri</span>
					</li>
				</ul>
			</div>

			{#if !data.user}
				<a
					href="/auth?mode=register"
					class="mt-6 block w-full rounded-xl bg-slate-900 py-2.5 text-center text-sm font-bold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-white"
				>
					Daftar Akun Gratis
				</a>
			{:else}
				<div class="mt-6 rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-center font-mono text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-[#0B0F14] dark:text-slate-300">
					{currentTier === 'supporter'
						? 'Sudah termasuk di Akun Bebas'
						: `Sisa hari ini: ${data.remainingDailyQuota}/${data.loginDailyLimit} soal`}
				</div>
			{/if}
		</div>

		<!-- Tier 3: Akun Bebas (Supporter via SociaBuzz) -->
		<div class="flex flex-col justify-between rounded-2xl border-2 border-teal-600 bg-white p-6 shadow-xs dark:border-teal-500 dark:bg-[#121820]">
			<div>
				<div class="flex items-center justify-between">
					<span class="text-xs font-bold tracking-wider text-teal-700 uppercase dark:text-teal-400">
						Paket 03 • Direkomendasikan
					</span>
					{#if currentTier === 'supporter'}
						<span class="rounded-md bg-teal-600 px-2 py-0.5 text-[11px] font-bold text-white dark:bg-teal-500 dark:text-slate-950">
							Aktif (Bebas)
						</span>
					{/if}
				</div>
				<h2 class="mt-2 text-xl font-extrabold text-slate-900 dark:text-white">Akun Bebas</h2>
				<div class="mt-2 flex items-baseline gap-1.5">
					<span class="font-mono text-2xl font-bold text-slate-900 dark:text-white">
						Min. Rp {data.supporterMinAmount.toLocaleString('id-ID')}
					</span>
					<span class="text-xs text-slate-500 dark:text-slate-400">via SociaBuzz</span>
				</div>
				<p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
					Aktif otomatis via callback setelah transaksi berhasil.
				</p>

				<ul class="mt-5 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
					<li class="flex items-start gap-2">
						<span class="font-bold text-teal-600 dark:text-teal-400">✓</span>
						<span><strong>Akses tanpa batas harian (Unlimited)</strong> ke seluruh bank soal 2026</span>
					</li>
					<li class="flex items-start gap-2">
						<span class="font-bold text-teal-600 dark:text-teal-400">✓</span>
						<span>Simulasi CAT penuh berkali-kali tanpa menunggu reset</span>
					</li>
					<li class="flex items-start gap-2">
						<span class="font-bold text-teal-600 dark:text-teal-400">✓</span>
						<span>Dukungan penuh pembaruan bank soal & fitur Doktor CPNS</span>
					</li>
				</ul>

				<div class="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900 dark:border-teal-500/25 dark:bg-teal-500/10 dark:text-teal-200">
					<strong>Penting:</strong> Saat mengisi form SociaBuzz, gunakan <strong>email yang sama</strong>
					dengan email akun Doktor CPNS kamu
					{#if data.user}
						(<span class="font-mono font-bold">{data.user.email}</span>)
					{/if}
					agar status <strong>Akun Bebas</strong> aktif otomatis!
				</div>
			</div>

			{#if currentTier === 'supporter'}
				<div class="mt-6 rounded-xl bg-teal-600/10 py-2.5 text-center text-sm font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
					Terima kasih! Akun Bebas kamu sudah aktif.
				</div>
			{:else}
				<a
					href={data.sociabuzzUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="mt-6 block w-full rounded-xl bg-slate-900 py-3 text-center text-sm font-bold text-white transition hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
				>
					Support via SociaBuzz →
				</a>
			{/if}
		</div>
	</div>
</div>
