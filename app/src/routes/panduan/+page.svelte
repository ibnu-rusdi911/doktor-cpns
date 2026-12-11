<script lang="ts">
	import ShareScoreCard from '$lib/components/ShareScoreCard.svelte';
	import { PASSING_GRADES_2026 } from '$lib/types/skd';
</script>

<svelte:head>
	<title>Panduan Pengguna Baru — Doktor CPNS</title>
	<meta
		name="description"
		content="Panduan singkat cara menggunakan Doktor CPNS dari HP: mulai latihan soal gratis, simulasi CAT, memahami Passing Grade SKD CPNS 2026, hingga memasang ke layar utama HP."
	/>
</svelte:head>

<div class="mx-auto max-w-3xl space-y-6">
	<!-- Header -->
	<div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:p-8 dark:border-slate-800 dark:bg-[#121820]">
		<div class="text-xs font-bold tracking-wider text-teal-700 uppercase dark:text-teal-400">
			Panduan Pemula • Ramah HP
		</div>
		<h1 class="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl dark:text-white">
			Baru pertama kali di Doktor CPNS? Mulai dari sini.
		</h1>
		<p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
			Tidak perlu bingung dengan istilah rumit. Cukup ikuti 3 langkah di bawah ini dari HP atau laptopmu
			untuk mulai latihan soal SKD CPNS 2026 secara gratis.
		</p>

		<div class="mt-5 grid gap-3 sm:grid-cols-3">
			<div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
				<div class="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 font-mono text-xs font-bold text-white">
					1
				</div>
				<h2 class="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">Coba 10 Soal Gratis</h2>
				<p class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
					Buka menu <strong>Latihan</strong>, pilih jawaban A–E. Tanpa perlu daftar dulu.
				</p>
			</div>

			<div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
				<div class="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 font-mono text-xs font-bold text-white">
					2
				</div>
				<h2 class="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">Baca Bedah Soal</h2>
				<p class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
					Setiap selesai jawab, lihat <strong>kata kunci berwarna</strong>, trik cepat TIU, & alasan kenapa opsi lain menjebak.
				</p>
			</div>

			<div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
				<div class="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 font-mono text-xs font-bold text-white">
					3
				</div>
				<h2 class="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">Cek Nilai & Ulangi Salah</h2>
				<p class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
					Buka menu <strong>Nilai / Diagnosa</strong> untuk melihat kelemahanmu, lalu klik <strong>Terapi Salah</strong>.
				</p>
			</div>
		</div>

		<div class="mt-5 flex flex-wrap gap-2.5">
			<a
				href="/latihan"
				class="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
			>
				Mulai Latihan Sekarang →
			</a>
			<a
				href="/simulasi"
				class="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
			>
				Coba Simulasi CAT
			</a>
		</div>
	</div>

	<!-- Passing Grade 2026 -->
	<div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#121820]">
		<h2 class="text-base font-extrabold text-slate-900 dark:text-white">
			Apa Saja Subtes & Passing Grade SKD CPNS 2026?
		</h2>
		<p class="mt-1 text-xs text-slate-600 dark:text-slate-400">
			Agar lulus SKD (Seleksi Kompetensi Dasar), nilai ketiga subtes harus melewati ambang batas minimal berikut:
		</p>
		<div class="mt-4 grid gap-3 sm:grid-cols-3">
			<div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
				<div class="text-xs font-bold text-teal-700 dark:text-teal-400">TWK (30 Soal)</div>
				<div class="mt-1 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
					Min. {PASSING_GRADES_2026.TWK}
				</div>
				<p class="mt-1 text-xs text-slate-600 dark:text-slate-400">
					Tes Wawasan Kebangsaan: Pancasila, UUD 1945, Integritas, Bela Negara, Bahasa Indonesia. Benar +5, Salah 0.
				</p>
			</div>
			<div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
				<div class="text-xs font-bold text-teal-700 dark:text-teal-400">TIU (35 Soal)</div>
				<div class="mt-1 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
					Min. {PASSING_GRADES_2026.TIU}
				</div>
				<p class="mt-1 text-xs text-slate-600 dark:text-slate-400">
					Tes Intelegensia Umum: Hitung cepat, Silogisme, Deret, Figural gambar. Target waktu ≤ 54 detik/soal.
				</p>
			</div>
			<div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
				<div class="text-xs font-bold text-teal-700 dark:text-teal-400">TKP (45 Soal)</div>
				<div class="mt-1 font-mono text-2xl font-extrabold text-slate-900 dark:text-white">
					Min. {PASSING_GRADES_2026.TKP}
				</div>
				<p class="mt-1 text-xs text-slate-600 dark:text-slate-400">
					Tes Karakteristik Pribadi: Pelayanan publik, Jejaring, Profesionalisme, Anti-Radikalisme, Etika Digital/AI. Skor 1–5.
				</p>
			</div>
		</div>
	</div>

	<!-- Bedanya Fitur -->
	<div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#121820]">
		<h2 class="text-base font-extrabold text-slate-900 dark:text-white">
			Bedanya Menu Latihan, Simulasi, dan Nilai?
		</h2>
		<div class="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
			<div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0B0F14]">
				<strong class="text-slate-900 dark:text-white">1. Latihan (Mode X-Ray):</strong>
				Belajar santai soal demi soal. Begitu pilih jawaban, kunci, kata kunci sorotan, trik cepat, dan alasan pengecoh langsung muncul. Cocok untuk belajar harian.
			</div>
			<div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0B0F14]">
				<strong class="text-slate-900 dark:text-white">2. Simulasi CAT:</strong>
				Latihan dengan hitung mundur seperti ujian BKN asli. Kunci & pembahasan baru muncul setelah kamu klik <strong>Selesai</strong>, lengkap dengan nilai TWK/TIU/TKP dan kartu skor yang bisa dibagikan ke WA / IG Story.
			</div>
			<div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0B0F14]">
				<strong class="text-slate-900 dark:text-white">3. Nilai / Diagnosa:</strong>
				Merekam jenis jebakan yang paling sering bikin kamu salah. Kamu bisa klik <strong>Terapi Salah</strong> untuk khusus mengulang soal yang masih keliru.
			</div>
		</div>
	</div>

	<!-- Cara Pasang ke Layar Utama HP -->
	<div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#121820]">
		<h2 class="text-base font-extrabold text-slate-900 dark:text-white">
			Cara Simpan Doktor CPNS di Layar Utama HP (Seperti Aplikasi)
		</h2>
		<div class="mt-3 grid gap-3 sm:grid-cols-2 text-xs text-slate-600 dark:text-slate-300">
			<div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
				<div class="font-bold text-slate-900 dark:text-white">HP Android (Google Chrome)</div>
				<ol class="mt-2 list-decimal space-y-1 pl-4">
					<li>Buka <strong>doktor-cpns.my.id</strong> di Chrome.</li>
					<li>Ketuk ikon <strong>titik tiga (⋮)</strong> di pojok kanan atas.</li>
					<li>Pilih <strong>Tambahkan ke layar utama</strong> (<em>Add to Home screen</em>) → <strong>Tambah</strong>.</li>
				</ol>
			</div>
			<div class="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#0B0F14]">
				<div class="font-bold text-slate-900 dark:text-white">iPhone / iPad (Safari)</div>
				<ol class="mt-2 list-decimal space-y-1 pl-4">
					<li>Buka <strong>doktor-cpns.my.id</strong> di Safari.</li>
					<li>Ketuk ikon <strong>Bagikan (kotak panah ke atas)</strong> di tengah bawah.</li>
					<li>Geser ke bawah, pilih <strong>Tambah ke Layar Utama</strong> → <strong>Tambah</strong>.</li>
				</ol>
			</div>
		</div>
	</div>

	<!-- FAQ Collapsible -->
	<div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#121820]">
		<h2 class="text-base font-extrabold text-slate-900 dark:text-white">Pertanyaan yang Sering Ditanyakan</h2>
		<div class="mt-3 space-y-2.5 text-sm">
			<details class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0B0F14]">
				<summary class="cursor-pointer font-bold text-slate-900 dark:text-white">
					Apakah Doktor CPNS gratis?
				</summary>
				<p class="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
					Ya! Tanpa login kamu langsung dapat 10 soal gratis. Jika login gratis (bisa 1 klik pakai akun Google),
					kamu mendapat <strong>110 soal/hari (1 modul penuh SKD)</strong> yang reset otomatis setiap pukul 00:00 WIB.
				</p>
			</details>

			<details class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0B0F14]">
				<summary class="cursor-pointer font-bold text-slate-900 dark:text-white">
					Bagaimana cara daftar paling gampang dari HP?
				</summary>
				<p class="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
					Klik tombol <strong>Masuk</strong> di pojok kanan atas, lalu pilih <strong>Lanjutkan dengan Google</strong>.
					Tidak perlu bikin password baru, langsung aktif dalam 3 detik.
				</p>
			</details>

			<details class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#0B0F14]">
				<summary class="cursor-pointer font-bold text-slate-900 dark:text-white">
					Bagaimana cara buka akses tanpa batas (Akun Bebas)?
				</summary>
				<p class="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
					Buka menu <strong>Paket</strong>, klik tombol SociaBuzz, lalu isi <strong>alamat email yang sama</strong>
					dengan akun Doktor CPNS-mu saat berdonasi. Status Akun Bebas langsung aktif otomatis dalam hitungan detik!
				</p>
			</details>
		</div>
	</div>

	<ShareScoreCard mode="invite" title="Ajak Teman Pejuang CPNS 2026 Belajar Bareng" />
</div>
