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
		{ href: '/paket', label: 'Paket' }
	];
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
			<div class="flex items-center gap-2">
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
						class="hidden items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition sm:flex {data.user.tier === 'supporter'
							? 'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-500/35 dark:bg-teal-500/15 dark:text-teal-300'
							: 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#121820] dark:text-slate-200'}"
					>
						<span class="h-2 w-2 rounded-full {data.user.tier === 'supporter' ? 'bg-teal-500' : 'bg-amber-500'}"></span>
						<span>{data.user.nama}</span>
						<span class="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase {data.user.tier === 'supporter'
							? 'bg-teal-600/15 text-teal-800 dark:bg-teal-400/20 dark:text-teal-200'
							: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}">
							{data.user.tier === 'supporter' ? 'Bebas' : `${data.remainingDailyQuota}/${data.loginDailyLimit}`}
						</span>
					</a>
					<button
						type="button"
						onclick={handleLogout}
						class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-[#121820] dark:text-slate-300 dark:hover:bg-slate-800"
					>
						Keluar
					</button>
				{:else}
					<span class="hidden rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 font-mono text-xs font-semibold text-amber-800 sm:inline-flex dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
						Gratis {quotaStore.remaining ?? data.remainingFreeQuota}/{data.guestFreeLimit}
					</span>
					<a
						href="/auth?mode=login"
						class="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
					>
						Masuk
					</a>
				{/if}
			</div>
		</div>

		<!-- Mobile Navigation -->
		<div class="flex gap-1 overflow-x-auto border-t border-slate-200/70 px-3 py-2 md:hidden dark:border-slate-800/70">
			{#each navItems as item}
				{@const active =
					page.url.pathname === item.href ||
					(item.href !== '/' && page.url.pathname.startsWith(item.href))}
				<a
					href={item.href}
					class="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold {active
						? 'bg-slate-900 text-white dark:bg-slate-800 dark:text-teal-300'
						: 'text-slate-600 dark:text-slate-400'}"
				>
					{item.label}
				</a>
			{/each}
		</div>
	</header>

	<main class="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:py-10">
		{@render children()}
	</main>

	<footer class="border-t border-slate-200/80 py-6 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
		<div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row">
			<div class="text-center sm:text-left">
				<span class="font-bold text-slate-800 dark:text-slate-200">Doktor CPNS</span>
				<span class="mx-1.5 text-slate-300 dark:text-slate-700">•</span>
				<span>Platform independen latihan logika & psikometri SKD CPNS 2026.</span>
			</div>
			<div class="flex flex-wrap items-center gap-4 font-medium">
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
</div>
