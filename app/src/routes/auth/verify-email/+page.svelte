<script lang="ts">
	let { data } = $props();
</script>

<div class="mx-auto max-w-md py-10">
	<div class="rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-xs dark:border-slate-800 dark:bg-[#121820]">
		<div
			class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl text-xl font-black {data.verified
				? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
				: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'}"
		>
			{data.verified ? '✓' : '!'}
		</div>
		<h1 class="text-xl font-extrabold text-slate-900 dark:text-white">
			{data.verified ? 'Email Terverifikasi' : 'Verifikasi Gagal'}
		</h1>
		<p class="mt-2 text-sm text-slate-600 dark:text-slate-300">{data.message}</p>
		<a
			href="/latihan"
			class="mt-6 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400"
		>
			Lanjut ke Latihan →
		</a>
	</div>
</div>
