<script lang="ts">
	import ShareScoreCard from '$lib/components/ShareScoreCard.svelte';

	let { data } = $props();
</script>

<div class="space-y-10">
	<!-- Editorial Asymmetric Hero -->
	<section class="grid items-center gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:p-10 lg:grid-cols-[1.2fr_0.95fr] dark:border-slate-800 dark:bg-[#121820]">
		<div class="space-y-5">
			<div class="inline-flex items-center gap-2 rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-bold tracking-wide text-teal-800 uppercase dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300">
				<span class="h-1.5 w-1.5 rounded-full bg-teal-600 dark:bg-teal-400"></span>
				SKD CPNS 2026 • PermenPANRB 18/2026
			</div>

			<h1 class="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.12] dark:text-white">
				Latihan SKD CPNS 2026 & bedah jebakan soal sebelum hari ujian.
			</h1>

			<p class="max-w-xl text-sm leading-relaxed text-slate-600 md:text-[15px] dark:text-slate-300">
				<strong>Doktor CPNS</strong> membantu kamu paham alasan di balik setiap kunci jawaban—lengkap
				dengan <strong>sorotan kata kunci TWK</strong>, <strong>trik cepat TIU</strong> (target ≤ 54 detik),
				dan <strong>penjelasan skor 1–5 TKP</strong>.
			</p>

			<div class="flex flex-wrap items-center gap-2.5 pt-1 sm:gap-3">
				<a
					href="/latihan"
					class="w-full rounded-xl bg-slate-900 px-5 py-3 text-center text-sm font-bold text-white transition hover:bg-slate-800 sm:w-auto dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
				>
					{data.user ? 'Mulai Latihan X-Ray' : 'Coba 10 Soal Gratis (Tanpa Daftar)'}
				</a>
				<a
					href="/simulasi"
					class="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-sm font-bold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 sm:flex-none sm:px-5 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-800"
				>
					Simulasi CAT
				</a>
				<a
					href="/panduan"
					class="flex-1 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-center text-sm font-bold text-teal-800 transition hover:bg-teal-100 sm:flex-none dark:border-teal-500/30 dark:bg-teal-500/10 dark:text-teal-300"
				>
					Panduan Pemula
				</a>
			</div>

			{#if !data.user}
				<div class="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200">
					<span>
						Mode Tamu: tersisa <strong class="font-mono">{data.remainingFreeQuota}/{data.guestFreeLimit}</strong> soal gratis.
					</span>
					<a href="/auth?mode=register" class="font-bold text-amber-950 underline dark:text-amber-300">
						Daftar gratis untuk buka modul penuh
					</a>
				</div>
			{:else}
				<div class="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/80 px-3.5 py-2 text-xs font-medium text-teal-900 dark:border-teal-500/25 dark:bg-teal-500/10 dark:text-teal-200">
					<span class="h-2 w-2 rounded-full bg-teal-500"></span>
					Akses penuh aktif untuk <strong>{data.user.nama}</strong>.
				</div>
			{/if}
		</div>

		<!-- Authentic X-Ray Clinical Preview Card (No AI Slop) -->
		<div class="rounded-xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-[#0B0F14]">
			<div class="mb-3 flex items-center justify-between border-b border-slate-200 pb-2.5 dark:border-slate-800">
				<span class="font-mono text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
					Pratinjau Mode X-Ray
				</span>
				<span class="rounded bg-teal-600/10 px-2 py-0.5 font-mono text-[11px] font-bold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
					TKP • Etika AI
				</span>
			</div>

			<p class="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
				Rekan kerja mengusulkan mengunggah
				<span class="rounded border-b-2 border-teal-500 bg-teal-100 px-1 font-semibold text-teal-950 dark:bg-teal-500/20 dark:text-teal-100">
					data NIK & alamat warga
				</span>
				ke
				<span class="rounded border-b-2 border-rose-500 bg-rose-100 px-1 font-semibold text-rose-950 dark:bg-rose-500/20 dark:text-rose-100">
					layanan AI publik gratis
				</span>
				agar laporan selesai cepat...
			</p>

			<div class="mt-4 space-y-2 text-xs">
				<div class="rounded-lg border border-emerald-200 bg-emerald-50/80 p-2.5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
					<div class="flex items-center justify-between gap-2">
						<span class="font-bold text-emerald-900 dark:text-emerald-200">Kunci Terbaik</span>
						<span class="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">Skor 5</span>
					</div>
					<p class="mt-0.5 text-[11px] text-emerald-800 dark:text-emerald-300/90">
						Patuh UU PDP + edukasi kolaboratif + solusi anonimisasi konkret.
					</p>
				</div>

				<div class="rounded-lg border border-rose-200 bg-rose-50/70 p-2.5 dark:border-rose-500/30 dark:bg-rose-500/10">
					<div class="flex items-center justify-between gap-2">
						<span class="font-bold text-rose-900 dark:text-rose-200">Heroik Melanggar SOP</span>
						<span class="font-mono text-[11px] font-bold text-rose-700 dark:text-rose-300">Skor 3</span>
					</div>
					<p class="mt-0.5 text-[11px] text-rose-800 dark:text-rose-300/90">
						Langsung mematikan komputer rekan — terlihat tegas, namun merusak etika kerja.
					</p>
				</div>
			</div>
		</div>
	</section>

	<!-- Bank Soal Metrics Strip -->
	<section class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
		<div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121820]">
			<div class="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
				Bank Soal Aktif
			</div>
			<div class="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">
				{data.counts.total}
			</div>
			<div class="mt-1 text-xs text-teal-700 dark:text-teal-400">Terverifikasi struktur X-Ray</div>
		</div>

		<a
			href="/latihan?subtes=TWK"
			class="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-teal-500/60 dark:border-slate-800 dark:bg-[#121820] dark:hover:border-teal-500/50"
		>
			<div class="flex items-center justify-between">
				<span class="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">TWK</span>
				<span class="text-xs font-semibold text-teal-700 transition group-hover:translate-x-0.5 dark:text-teal-400">Latih →</span>
			</div>
			<div class="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">{data.counts.TWK}</div>
			<div class="mt-1 text-xs text-slate-500 dark:text-slate-400">Highlight frasa & corong eliminasi</div>
		</a>

		<a
			href="/latihan?subtes=TIU"
			class="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-teal-500/60 dark:border-slate-800 dark:bg-[#121820] dark:hover:border-teal-500/50"
		>
			<div class="flex items-center justify-between">
				<span class="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">TIU</span>
				<span class="text-xs font-semibold text-teal-700 transition group-hover:translate-x-0.5 dark:text-teal-400">Latih →</span>
			</div>
			<div class="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">{data.counts.TIU}</div>
			<div class="mt-1 text-xs text-slate-500 dark:text-slate-400">Dual-Track Solver & Matriks 3×3</div>
		</a>

		<a
			href="/latihan?subtes=TKP"
			class="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-teal-500/60 dark:border-slate-800 dark:bg-[#121820] dark:hover:border-teal-500/50"
		>
			<div class="flex items-center justify-between">
				<span class="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">TKP</span>
				<span class="text-xs font-semibold text-teal-700 transition group-hover:translate-x-0.5 dark:text-teal-400">Latih →</span>
			</div>
			<div class="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">{data.counts.TKP}</div>
			<div class="mt-1 text-xs text-slate-500 dark:text-slate-400">Kalibrasi skor 1–5 & Etika AI</div>
		</a>
	</section>

	<!-- Cara Pakai 3 Langkah (Ramah Pemula) -->
	<section class="grid gap-4 md:grid-cols-3">
		<div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121820]">
			<div class="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">LANGKAH 1 • LANGSUNG COBA</div>
			<h2 class="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">Jawab Soal TWK, TIU, atau TKP</h2>
			<p class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
				Langsung coba 10 soal gratis tanpa daftar. Mau kuota 110 soal/hari gratis? Cukup login 1 klik pakai akun Google.
			</p>
		</div>

		<div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121820]">
			<div class="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">LANGKAH 2 • BEDAH JEBAKAN</div>
			<h2 class="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">Lihat Kata Kunci & Trik Cepat</h2>
			<p class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
				Setiap selesai menjawab, sistem menyorot kata kunci di soal, membongkar kenapa opsi lain menjebak, dan memberi trik cepat TIU.
			</p>
		</div>

		<div class="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121820]">
			<div class="font-mono text-xs font-bold text-teal-700 dark:text-teal-400">LANGKAH 3 • CEK NILAI & SHARE</div>
			<h2 class="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">Ulangi Soal Salah & Bagikan Skor</h2>
			<p class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
				Pantau kelemahanmu di menu <strong>Nilai / Diagnosa</strong>, latih ulang soal yang salah, dan bagikan kartu skor tryout ke WhatsApp atau IG Story.
			</p>
		</div>
	</section>

	<!-- Viral Share Strip -->
	<ShareScoreCard mode="invite" title="Punya Teman Pejuang CPNS 2026? Ajak Latihan Bareng!" compact />
</div>
