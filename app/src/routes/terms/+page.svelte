<script lang="ts">
	import { SUPPORTER_MIN_AMOUNT } from '$lib/types/skd';
</script>

<svelte:head>
	<title>Syarat & Ketentuan — Doktor CPNS</title>
</svelte:head>

<article class="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 md:p-10 dark:border-slate-800 dark:bg-[#121820]">
	<div>
		<div class="text-xs font-bold tracking-wider text-teal-700 uppercase dark:text-teal-400">Legal</div>
		<h1 class="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl dark:text-white">
			Syarat & Ketentuan Penggunaan
		</h1>
		<p class="mt-1 font-mono text-xs text-slate-500">Pembaruan terakhir: 11 Desember 2026</p>
	</div>

	<div class="space-y-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
		<section class="space-y-1.5">
			<h2 class="text-base font-bold text-slate-900 dark:text-white">1. Ruang Lingkup Layanan</h2>
			<p>
				Doktor CPNS menyediakan sarana latihan dan simulasi CAT SKD CPNS 2026 berbasis analisis psikometri.
				Penggunaan platform ini tidak menjamin kelulusan seleksi resmi pemerintah; hasil akhir sepenuhnya
				bergantung pada kesiapan peserta dan ketentuan resmi Panselnas/BKN.
			</p>
		</section>

		<section class="space-y-1.5">
			<h2 class="text-base font-bold text-slate-900 dark:text-white">2. Paket Akses & Support SociaBuzz</h2>
			<ul class="list-disc space-y-1 pl-5">
				<li><strong>Tamu (Free):</strong> Maksimal 10 pertanyaan gratis untuk mencoba fitur.</li>
				<li><strong>Akun Login:</strong> Maksimal 1 modul penuh (110 soal) per hari dengan reset otomatis pukul 00:00 WIB.</li>
				<li><strong>Akun Bebas (Supporter):</strong> Akses tanpa batas harian yang aktif otomatis setelah melakukan support sukarela minimal <strong>Rp {SUPPORTER_MIN_AMOUNT.toLocaleString('id-ID')}</strong> melalui SociaBuzz menggunakan alamat email yang sama dengan akun Doktor CPNS. Dukungan via SociaBuzz bersifat sukarela dan tidak dapat dikembalikan (<em>non-refundable</em>).</li>
			</ul>
		</section>

		<section class="space-y-1.5">
			<h2 class="text-base font-bold text-slate-900 dark:text-white">3. Larangan Penyalahgunaan & Anti-Scraping</h2>
			<p>
				Pengguna dilarang melakukan <em>automated scraping</em>, ekstraksi massal bank soal/analisis Mode X-Ray,
				upaya <em>brute-force</em>, atau manipulasi kuota sistem. Pelanggaran dapat mengakibatkan pembatasan
				akses IP maupun penangguhan akun.
			</p>
		</section>

		<section class="space-y-1.5">
			<h2 class="text-base font-bold text-slate-900 dark:text-white">4. Hak Kekayaan Intelektual</h2>
			<p>
				Seluruh struktur analisis Mode X-Ray, taksonomi pengecoh, ilustrasi SVG figural, dan antarmuka
				Doktor CPNS dilindungi untuk penggunaan belajar pribadi dan dilarang diperjualbelikan ulang tanpa izin tertulis.
			</p>
		</section>
	</div>
</article>
