<script lang="ts">
	interface SubtesMetric {
		label: string;
		value: string;
		sub?: string;
		passed?: boolean;
	}

	interface Props {
		mode: 'simulasi' | 'analitik' | 'invite';
		title?: string;
		headlineValue?: string;
		headlineLabel?: string;
		statusText?: string;
		statusPassed?: boolean;
		metrics?: SubtesMetric[];
		userName?: string | null;
		compact?: boolean;
	}

	let {
		mode,
		title = 'Bagikan Hasil & Ajak Pejuang CPNS',
		headlineValue = '',
		headlineLabel = '',
		statusText = '',
		statusPassed = true,
		metrics = [],
		userName = null,
		compact = false
	}: Props = $props();

	let copied = $state(false);
	let generating = $state(false);
	let feedbackMsg = $state('');

	const SITE_URL = 'https://doktor-cpns.my.id';

	const shareText = $derived.by(() => {
		if (mode === 'simulasi') {
			const breakdown = metrics.map((m) => `${m.label}: ${m.value}`).join(' | ');
			return [
				`Hasil Simulasi CAT SKD CPNS 2026 saya di Doktor CPNS!`,
				`Total Skor: ${headlineValue} (${statusText || 'Selesai'})`,
				breakdown ? breakdown : '',
				``,
				`Latihan gratis lengkap dengan bedah jebakan soal & trik cepat TIU di sini:`,
				SITE_URL
			]
				.filter(Boolean)
				.join('\n');
		}
		if (mode === 'analitik') {
			const breakdown = metrics.map((m) => `${m.label}: ${m.value}`).join(' | ');
			return [
				`Rapor Persiapan SKD CPNS 2026 saya di Doktor CPNS!`,
				`${headlineLabel}: ${headlineValue}`,
				breakdown ? breakdown : '',
				``,
				`Cek kelemahan & latihan soal CPNS 2026 gratis di sini:`,
				SITE_URL
			]
				.filter(Boolean)
				.join('\n');
		}
		return [
			`Lagi latihan SKD CPNS 2026 gratis di Doktor CPNS!`,
			`Enak banget karena langsung kelihatan kata kunci, trik cepat TIU, & jebakan soal TWK/TKP.`,
			`Coba gratis sekarang di:`,
			SITE_URL
		].join('\n');
	});

	const waUrl = $derived(`https://wa.me/?text=${encodeURIComponent(shareText)}`);
	const xUrl = $derived(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`);
	const tgUrl = $derived(
		`https://t.me/share/url?url=${encodeURIComponent(SITE_URL)}&text=${encodeURIComponent(shareText.replace(SITE_URL, '').trim())}`
	);

	function roundRectPath(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		w: number,
		h: number,
		r: number
	) {
		ctx.beginPath();
		ctx.moveTo(x + r, y);
		ctx.arcTo(x + w, y, x + w, y + h, r);
		ctx.arcTo(x + w, y + h, x, y + h, r);
		ctx.arcTo(x, y + h, x, y, r);
		ctx.arcTo(x, y, x + w, y, r);
		ctx.closePath();
	}

	async function renderCardBlob(): Promise<Blob | null> {
		const canvas = document.createElement('canvas');
		canvas.width = 1080;
		canvas.height = 1350;
		const ctx = canvas.getContext('2d');
		if (!ctx) return null;

		// Background gradient (editorial dark slate + subtle teal glow)
		const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
		bg.addColorStop(0, '#0B0F14');
		bg.addColorStop(0.55, '#0F172A');
		bg.addColorStop(1, '#082F2E');
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, 1080, 1350);

		// Decorative subtle grid lines
		ctx.strokeStyle = 'rgba(45, 212, 191, 0.06)';
		ctx.lineWidth = 1;
		for (let x = 90; x < 1080; x += 90) {
			ctx.beginPath();
			ctx.moveTo(x, 0);
			ctx.lineTo(x, 1350);
			ctx.stroke();
		}
		for (let y = 90; y < 1350; y += 90) {
			ctx.beginPath();
			ctx.moveTo(0, y);
			ctx.lineTo(1080, y);
			ctx.stroke();
		}

		// Header Brand Mark
		roundRectPath(ctx, 84, 84, 72, 72, 18);
		ctx.fillStyle = 'rgba(20, 184, 166, 0.18)';
		ctx.fill();
		ctx.strokeStyle = 'rgba(45, 212, 191, 0.5)';
		ctx.lineWidth = 2;
		ctx.stroke();

		// Medical cross icon
		ctx.fillStyle = '#2DD4BF';
		roundRectPath(ctx, 111, 98, 18, 44, 5);
		ctx.fill();
		roundRectPath(ctx, 98, 111, 44, 18, 5);
		ctx.fill();
		ctx.beginPath();
		ctx.arc(120, 120, 5, 0, Math.PI * 2);
		ctx.fillStyle = '#0B0F14';
		ctx.fill();

		ctx.fillStyle = '#FFFFFF';
		ctx.font = '800 42px system-ui, -apple-system, sans-serif';
		ctx.fillText('Doktor CPNS', 176, 122);
		ctx.fillStyle = '#94A3B8';
		ctx.font = '600 24px system-ui, -apple-system, sans-serif';
		ctx.fillText('Klinik Pola SKD CPNS 2026', 176, 154);

		// Badge
		const badgeText =
			mode === 'simulasi' ? 'RAPOR SIMULASI CAT 2026' : 'RAPOR PERSIAPAN CPNS 2026';
		roundRectPath(ctx, 84, 210, 420, 48, 12);
		ctx.fillStyle = 'rgba(20, 184, 166, 0.14)';
		ctx.fill();
		ctx.strokeStyle = 'rgba(45, 212, 191, 0.45)';
		ctx.lineWidth = 1.5;
		ctx.stroke();
		ctx.fillStyle = '#5EEAD4';
		ctx.font = '700 22px ui-monospace, SFMono-Regular, monospace';
		ctx.fillText(badgeText, 108, 242);

		if (userName) {
			ctx.fillStyle = '#CBD5E1';
			ctx.font = '600 28px system-ui, -apple-system, sans-serif';
			ctx.fillText(`Peserta: ${userName}`, 84, 308);
		}

		// Main Score Card Box
		roundRectPath(ctx, 84, 345, 912, 340, 32);
		ctx.fillStyle = 'rgba(18, 24, 32, 0.92)';
		ctx.fill();
		ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
		ctx.lineWidth = 2;
		ctx.stroke();

		ctx.fillStyle = '#94A3B8';
		ctx.font = '700 26px system-ui, -apple-system, sans-serif';
		ctx.fillText((headlineLabel || 'TOTAL SKOR SKD').toUpperCase(), 134, 415);

		ctx.fillStyle = '#FFFFFF';
		ctx.font = '800 132px ui-monospace, SFMono-Regular, monospace';
		ctx.fillText(headlineValue || '0', 134, 558);

		if (statusText) {
			const pillColor = statusPassed ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)';
			const pillBorder = statusPassed ? '#34D399' : '#FBBF24';
			const pillText = statusPassed ? '#6EE7B7' : '#FDE68A';
			roundRectPath(ctx, 134, 594, Math.min(812, statusText.length * 16 + 56), 54, 14);
			ctx.fillStyle = pillColor;
			ctx.fill();
			ctx.strokeStyle = pillBorder;
			ctx.lineWidth = 2;
			ctx.stroke();
			ctx.fillStyle = pillText;
			ctx.font = '700 24px system-ui, -apple-system, sans-serif';
			ctx.fillText(statusText, 160, 629);
		}

		// Metrics Grid (up to 3 columns)
		const visibleMetrics = metrics.slice(0, 3);
		if (visibleMetrics.length > 0) {
			const gap = 24;
			const cardW = (912 - gap * (visibleMetrics.length - 1)) / visibleMetrics.length;
			visibleMetrics.forEach((m, idx) => {
				const x = 84 + idx * (cardW + gap);
				const y = 720;
				roundRectPath(ctx, x, y, cardW, 240, 26);
				ctx.fillStyle = 'rgba(18, 24, 32, 0.9)';
				ctx.fill();
				ctx.strokeStyle =
					m.passed === true
						? 'rgba(52, 211, 153, 0.5)'
						: m.passed === false
							? 'rgba(251, 113, 133, 0.45)'
							: 'rgba(148, 163, 184, 0.22)';
				ctx.lineWidth = 2;
				ctx.stroke();

				ctx.fillStyle = '#94A3B8';
				ctx.font = '700 24px system-ui, -apple-system, sans-serif';
				ctx.fillText(m.label, x + 32, y + 58);

				ctx.fillStyle = '#FFFFFF';
				ctx.font = '800 66px ui-monospace, SFMono-Regular, monospace';
				ctx.fillText(m.value, x + 32, y + 148);

				if (m.sub) {
					ctx.fillStyle = m.passed === false ? '#FDA4AF' : '#5EEAD4';
					ctx.font = '600 22px system-ui, -apple-system, sans-serif';
					ctx.fillText(m.sub.slice(0, 24), x + 32, y + 202);
				}
			});
		}

		// Footer Promo Callout
		roundRectPath(ctx, 84, 1020, 912, 236, 28);
		ctx.fillStyle = 'rgba(20, 184, 166, 0.14)';
		ctx.fill();
		ctx.strokeStyle = 'rgba(45, 212, 191, 0.45)';
		ctx.lineWidth = 2;
		ctx.stroke();

		ctx.fillStyle = '#E2E8F0';
		ctx.font = '700 32px system-ui, -apple-system, sans-serif';
		ctx.fillText('Bisa kalahkan skor SKD CPNS 2026 ini?', 132, 1094);

		ctx.fillStyle = '#94A3B8';
		ctx.font = '500 25px system-ui, -apple-system, sans-serif';
		ctx.fillText('Latihan soal gratis + bedah jebakan soal & trik cepat TIU di:', 132, 1142);

		ctx.fillStyle = '#2DD4BF';
		ctx.font = '800 40px ui-monospace, SFMono-Regular, monospace';
		ctx.fillText('doktor-cpns.my.id', 132, 1212);

		return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
	}

	async function handleDownloadPng() {
		generating = true;
		feedbackMsg = '';
		try {
			const blob = await renderCardBlob();
			if (!blob) return;
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `skor-doktor-cpns-${Date.now()}.png`;
			a.click();
			setTimeout(() => URL.revokeObjectURL(url), 1000);
			feedbackMsg = 'Kartu skor PNG berhasil disimpan! Siap diunggah ke IG Story / Status WA.';
		} finally {
			generating = false;
		}
	}

	async function handleNativeShare() {
		generating = true;
		feedbackMsg = '';
		try {
			const nav = navigator as Navigator & {
				canShare?: (data?: ShareData) => boolean;
			};

			if (mode !== 'invite' && nav.share) {
				const blob = await renderCardBlob();
				if (blob) {
					const file = new File([blob], 'skor-doktor-cpns.png', { type: 'image/png' });
					if (nav.canShare && nav.canShare({ files: [file] })) {
						await nav.share({
							title: 'Hasil SKD CPNS 2026 — Doktor CPNS',
							text: shareText,
							files: [file]
						});
						return;
					}
				}
			}

			if (nav.share) {
				await nav.share({
					title: 'Doktor CPNS — Latihan SKD CPNS 2026 Gratis',
					text: shareText,
					url: SITE_URL
				});
			} else {
				await handleCopy();
			}
		} catch (err) {
			// User cancelled native share sheet — ignore silently
			if (err instanceof Error && err.name === 'AbortError') return;
			await handleCopy();
		} finally {
			generating = false;
		}
	}

	async function handleCopy() {
		try {
			await navigator.clipboard.writeText(shareText);
			copied = true;
			feedbackMsg = 'Teks & link berhasil disalin! Tinggal tempel di WA, Telegram, atau media sosial.';
			setTimeout(() => (copied = false), 2500);
		} catch {
			feedbackMsg = 'Salin link manual: https://doktor-cpns.my.id';
		}
	}
</script>

<section
	class="rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/80 via-white to-slate-50 shadow-xs dark:border-teal-500/25 dark:from-teal-500/10 dark:via-[#121820] dark:to-[#121820] {compact
		? 'p-4'
		: 'p-5 md:p-6'}"
>
	<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
		<div>
			<div class="text-[11px] font-bold tracking-wider text-teal-700 uppercase dark:text-teal-400">
				Bagikan ke Media Sosial
			</div>
			<h2 class="mt-0.5 text-base font-extrabold text-slate-900 dark:text-white">
				{title}
			</h2>
			<p class="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
				{#if mode === 'invite'}
					Bantu teman pejuang CPNS 2026 latihan gratis bareng di <span class="font-mono font-semibold">doktor-cpns.my.id</span>.
				{:else}
					Bagikan kartu skor ke Status WA, Grup Pejuang CPNS, IG Story, atau X dalam 1 klik.
				{/if}
			</p>
		</div>

		{#if mode !== 'invite'}
			<button
				type="button"
				disabled={generating}
				onclick={handleDownloadPng}
				class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-teal-300 bg-white px-3.5 py-2 text-xs font-bold text-teal-900 transition hover:bg-teal-50 disabled:opacity-60 dark:border-teal-500/40 dark:bg-[#0B0F14] dark:text-teal-200 dark:hover:bg-teal-500/10"
			>
				<svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
					<polyline points="7 10 12 15 17 10" />
					<line x1="12" y1="15" x2="12" y2="3" />
				</svg>
				<span>{generating ? 'Menyiapkan...' : 'Simpan Kartu (IG Story / WA)'}</span>
			</button>
		{/if}
	</div>

	<div class="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
		<a
			href={waUrl}
			target="_blank"
			rel="noopener noreferrer"
			class="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-500"
		>
			<span>WhatsApp</span>
		</a>

		<button
			type="button"
			disabled={generating}
			onclick={handleNativeShare}
			class="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
		>
			<span>{mode === 'invite' ? 'Bagikan Langsung' : 'Share Kartu & Link'}</span>
		</button>

		<a
			href={tgUrl}
			target="_blank"
			rel="noopener noreferrer"
			class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-200 dark:hover:bg-slate-800"
		>
			<span>Telegram</span>
		</a>

		<a
			href={xUrl}
			target="_blank"
			rel="noopener noreferrer"
			class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-200 dark:hover:bg-slate-800"
		>
			<span>Post ke X</span>
		</a>

		<button
			type="button"
			onclick={handleCopy}
			class="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 sm:col-span-1 dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-200 dark:hover:bg-slate-800"
		>
			<span>{copied ? '✓ Teks Tersalin' : 'Salin Teks & Link'}</span>
		</button>
	</div>

	{#if feedbackMsg}
		<p class="mt-2.5 text-xs font-medium text-teal-800 dark:text-teal-300">{feedbackMsg}</p>
	{/if}
</section>
