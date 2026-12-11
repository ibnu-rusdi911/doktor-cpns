<svelte:head>
	<title>Kebijakan Privasi — Doktor CPNS</title>
</svelte:head>

<article class="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 md:p-10 dark:border-slate-800 dark:bg-[#121820]">
	<div>
		<div class="text-xs font-bold tracking-wider text-teal-700 uppercase dark:text-teal-400">Legal</div>
		<h1 class="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl dark:text-white">
			Kebijakan Privasi
		</h1>
		<p class="mt-1 font-mono text-xs text-slate-500">Pembaruan terakhir: 11 Desember 2026</p>
	</div>

	<div class="space-y-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
		<section class="space-y-1.5">
			<h2 class="text-base font-bold text-slate-900 dark:text-white">1. Data yang Kami Kumpulkan</h2>
			<p>
				Kami hanya mengumpulkan data minimum yang diperlukan agar layanan berfungsi: nama, alamat email
				(baik melalui pendaftaran langsung maupun Google OAuth), kata sandi dalam bentuk hash PBKDF2
				(tidak pernah disimpan dalam teks biasa), riwayat jawaban latihan/simulasi, bookmark soal, serta
				catatan transaksi support SociaBuzz (email dan nominal) khusus untuk mengaktifkan status Akun Bebas.
			</p>
		</section>

		<section class="space-y-1.5">
			<h2 class="text-base font-bold text-slate-900 dark:text-white">2. Penggunaan Cookie</h2>
			<p>
				Doktor CPNS menggunakan cookie esensial (<code>skd_session</code> dan <code>skd_guest</code>)
				dengan atribut <code>HttpOnly</code> dan <code>SameSite=Lax</code> untuk menjaga sesi login dan
				menghitung kuota latihan gratis. Kami tidak menggunakan cookie pelacakan iklan pihak ketiga.
			</p>
		</section>

		<section class="space-y-1.5">
			<h2 class="text-base font-bold text-slate-900 dark:text-white">3. Keamanan & Penyimpanan Data</h2>
			<p>
				Seluruh data disimpan pada infrastruktur Cloudflare D1 dengan enkripsi saat transmisi (HTTPS).
				Token reset kata sandi dan verifikasi email disimpan dalam bentuk hash SHA-256 sekali pakai dan
				kedaluwarsa otomatis. Kami tidak pernah menjual atau membagikan data pribadi pengguna kepada pihak ketiga.
			</p>
		</section>

		<section class="space-y-1.5">
			<h2 class="text-base font-bold text-slate-900 dark:text-white">4. Hak Pengguna (UU PDP)</h2>
			<p>
				Pengguna dapat mereset rekam diagnosa psikometri kapan saja melalui halaman <strong>Diagnosa</strong>,
				atau menghubungi pengelola melalui kanal resmi di halaman Paket/SociaBuzz untuk permintaan penghapusan akun
				secara permanen.
			</p>
		</section>
	</div>
</article>
