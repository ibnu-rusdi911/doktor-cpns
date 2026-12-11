<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { quotaStore } from '$lib/stores/quota.svelte';
	import { themeStore } from '$lib/stores/theme.svelte';

	let { data, children } = $props();

	onMount(() => {
		themeStore.init();
	});

	$effect(() => {
		quotaStore.sync(data.remainingFreeQuota);
	});

	async function handleLogout() {
		await fetch('/api/auth/logout', { method: 'POST' });
		await invalidateAll();
	}

	const navItems = [
		{ href: '/', label: 'Beranda' },
		{ href: '/latihan', label: 'Latihan X-Ray' },
		{ href: '/simulasi', label: 'Simulasi CAT' },
		{ href: '/analitik', label: 'Diagnosa' },
		{ href: '/paket', label: 'Paket' },
		{ href: '/panduan', label: 'Panduan' }
	];

	const mobileBottomNav = [
		{ href: '/', label: 'Beranda', icon: 'home' },
		{ href: '/latihan', label: 'Latihan', icon: 'book' },
		{ href: '/simulasi', label: 'Simulasi', icon: 'clock' },
		{ href: '/analitik', label: 'Nilai', icon: 'chart' },
		{ href: '/paket', label: 'Paket', icon: 'badge' }
	] as const;
</script>

<svelte:head>
	<title>Doktor CPNS — Diagnosa Pola & Latihan SKD 2026</title>
	<meta
		name="description"
		content="Doktor CPNS membantu calon peserta SKD CPNS 2026 membedah pola pengecoh TWK, Jalur Kilat TIU, dan Kalibrasi Skor 5 TKP melalui Mode X-Ray & Diagnosa Psikometri."
	/>
	<meta property="og:site_name" content="Doktor CPNS" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content="Doktor CPNS — Diagnosa Pola & Latihan SKD 2026" />
	<meta
		property="og:description"
		content="Latihan CAT SKD CPNS 2026 dengan Mode X-Ray Pola, Dual-Track Solver TIU, Kalibrasi TKP 1–5, dan Diagnosa Kelemahan Psikometri."
	/>
	<meta property="og:url" content={page.url.href} />
	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content="Doktor CPNS — Diagnosa Pola SKD 2026" />
	<meta
		name="twitter:description"
		content="Bedah pola pengecoh CAT BKN, Jalur Kilat TIU, dan Kalibrasi Skor 5 TKP secara visual."
	/>
	<link rel="canonical" href="{page.url.origin}{page.url.pathname}" />
</svelte:head>

<div class="flex min-h-screen flex-col bg-[#F8F9FA] text-slate-900 transition-colors dark:bg-[#0B0F14] dark:text-slate-100">
	<header class="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B0F14]/85">
		<div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
			<!-- Brand Mark: Doktor CPNS -->
			<a href="/" class="flex items-center gap-2.5">
				<span class="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-teal-400 ring-1 ring-slate-900/10 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-500/30">
					<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
						<rect x="9.5" y="3" width="5" height="18" rx="1.5" fill="currentColor" />
						<rect x="3" y="9.5" width="18" height="5" rx="1.5" fill="currentColor" />
						<circle cx="12" cy="12" r="2.2" class="fill-white dark:fill-[#0B0F14]" />
					</svg>
				</span>
				<div class="leading-tight">
					<div class="text-[15px] font-extrabold tracking-tight text-slate-900 dark:text-white">
						Doktor <span class="text-teal-600 dark:text-teal-400">CPNS</span>
					</div>
					<div class="text-[11px] font-medium text-slate-500 dark:text-slate-400">
						Klinik Pola SKD 2026
					</div>
				</div>
			</a>

			<!-- Desktop Nav -->
			<nav class="hidden items-center gap-1 md:flex" aria-label="Navigasi Utama">
				{#each navItems as item}
					{@const active =
						page.url.pathname === item.href ||
						(item.href !== '/' && page.url.pathname.startsWith(item.href))}
					<a
						href={item.href}
						class="rounded-lg px-3 py-1.5 text-sm font-semibold transition {active
							? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-teal-300'
							: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white'}"
					>
						{item.label}
					</a>
				{/each}
			</nav>

			<!-- Right Actions -->
			<div class="flex items-center gap-1.5 sm:gap-2">
				<!-- Quick Panduan Button (Mobile) -->
				<a
					href="/panduan"
					aria-label="Panduan Pengguna Baru"
					title="Panduan Cara Pakai"
					class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-extrabold text-slate-600 transition hover:bg-slate-100 hover:text-teal-700 md:hidden dark:border-slate-800 dark:bg-[#121820] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-teal-300"
				>
					?
				</a>

				<!-- Light / Dark Theme Toggle -->
				<button
					type="button"
					onclick={() => themeStore.toggle()}
					aria-label={themeStore.mode === 'dark' ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap'}
					title={themeStore.mode === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
					class="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-[#121820] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
				>
					{#if themeStore.mode === 'dark'}
						<!-- Sun Icon -->
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<circle cx="12" cy="12" r="4" />
							<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
						</svg>
					{:else}
						<!-- Moon Icon -->
						<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
						</svg>
					{/if}
				</button>

				{#if data.user}
					<a
						href="/paket"
						class="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition sm:gap-2 sm:px-3 {data.user.tier === 'supporter'
							? 'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-300'
							: 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#121820] dark:text-slate-200'}"
					>
						<span class="h-2 w-2 shrink-0 rounded-full {data.user.tier === 'supporter' ? 'bg-teal-500' : 'bg-amber-500'}"></span>
						<span class="hidden max-w-[110px] truncate sm:inline">{data.user.nama}</span>
						<span class="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase {data.user.tier === 'supporter'
							? 'bg-teal-600/15 text-teal-800 dark:bg-teal-400/20 dark:text-teal-200'
							: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}">
							{data.user.tier === 'supporter' ? 'Bebas' : `${data.remainingDailyQuota}/${data.loginDailyLimit}`}
						</span>
					</a>
					<button
						type="button"
						onclick={handleLogout}
						class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:px-3 dark:border-slate-800 dark:bg-[#121820] dark:text-slate-300 dark:hover:bg-slate-800"
					>
						Keluar
					</button>
				{:else}
					<a
						href="/paket"
						title="Sisa soal gratis mode tamu"
						class="inline-flex items-center rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 font-mono text-[11px] font-semibold text-amber-800 sm:px-2.5 sm:text-xs dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
					>
						<span class="hidden sm:inline">Gratis&nbsp;</span>{quotaStore.remaining ?? data.remainingFreeQuota}/{data.guestFreeLimit}
					</a>
					<a
						href="/auth?mode=login"
						class="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800 sm:px-3.5 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
					>
						Masuk
					</a>
				{/if}
			</div>
		</div>
	</header>

	<main class="mx-auto w-full max-w-6xl flex-1 px-4 py-5 md:py-10">
		{@render children()}
	</main>

	<footer class="border-t border-slate-200/80 pb-24 pt-6 text-xs text-slate-500 md:pb-6 dark:border-slate-800/80 dark:text-slate-400">
		<div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row">
			<div class="text-center sm:text-left">
				<span class="font-bold text-slate-800 dark:text-slate-200">Doktor CPNS</span>
				<span class="mx-1.5 text-slate-300 dark:text-slate-700">•</span>
				<span>Platform independen latihan soal & pola SKD CPNS 2026.</span>
			</div>
			<div class="flex flex-wrap items-center justify-center gap-4 font-medium">
				<a href="/panduan" class="hover:text-teal-700 dark:hover:text-teal-400">Panduan</a>
				<a href="/tentang" class="hover:text-teal-700 dark:hover:text-teal-400">Tentang</a>
				<a href="/paket" class="hover:text-teal-700 dark:hover:text-teal-400">Paket</a>
				<a href="/privacy" class="hover:text-teal-700 dark:hover:text-teal-400">Kebijakan Privasi</a>
				<a href="/terms" class="hover:text-teal-700 dark:hover:text-teal-400">Syarat & Ketentuan</a>
				<a
					href={data.sociabuzzUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="font-semibold text-teal-700 hover:underline dark:text-teal-400"
				>
					Dukung via SociaBuzz ↗
				</a>
			</div>
		</div>
	</footer>

	<!-- Mobile Bottom Navigation Bar (Thumb-Friendly) -->
	<nav
		aria-label="Navigasi Bawah"
		class="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden dark:border-slate-800/90 dark:bg-[#0B0F14]/95"
	>
		<div class="grid grid-cols-5">
			{#each mobileBottomNav as item}
				{@const active =
					page.url.pathname === item.href ||
					(item.href !== '/' && page.url.pathname.startsWith(item.href))}
				<a
					href={item.href}
					class="flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition {active
						? 'text-teal-700 dark:text-teal-400'
						: 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}"
				>
					{#if item.icon === 'home'}
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M3 10.5 12 3l9 7.5" />
							<path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
						</svg>
					{:else if item.icon === 'book'}
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
							<path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
						</svg>
					{:else if item.icon === 'clock'}
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<circle cx="12" cy="12" r="9" />
							<path d="M12 7v5l3 2" />
						</svg>
					{:else if item.icon === 'chart'}
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M4 19h16" />
							<path d="M7 16v-5" />
							<path d="M12 16V7" />
							<path d="M17 16v-3" />
						</svg>
					{:else}
						<svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<path d="M12 2l3 6 6 .9-4.5 4.4 1 6.2L12 16.5 6.5 19.5l1-6.2L3 8.9 9 8z" />
						</svg>
					{/if}
					<span>{item.label}</span>
				</a>
			{/each}
		</div>
	</nav>
</div>
