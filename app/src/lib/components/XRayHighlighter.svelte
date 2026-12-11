<script lang="ts">
	import { KEYWORD_ROLE_META, type KataKunciItem } from '$lib/types/skd';

	let {
		text,
		keywords = [],
		active = false
	}: {
		text: string;
		keywords?: KataKunciItem[];
		active?: boolean;
	} = $props();

	let selectedNote = $state<KataKunciItem | null>(null);

	interface Segment {
		text: string;
		keyword?: KataKunciItem;
	}

	const segments = $derived.by<Segment[]>(() => {
		if (!active || !keywords || keywords.length === 0) {
			return [{ text }];
		}

		const sorted = [...keywords]
			.filter((k) => k.frasa && k.frasa.trim().length > 0)
			.sort((a, b) => b.frasa.length - a.frasa.length);

		interface MatchRange {
			start: number;
			end: number;
			keyword: KataKunciItem;
		}
		const ranges: MatchRange[] = [];

		for (const kw of sorted) {
			const idx = text.toLowerCase().indexOf(kw.frasa.toLowerCase());
			if (idx === -1) continue;
			const end = idx + kw.frasa.length;
			const overlaps = ranges.some((r) => !(end <= r.start || idx >= r.end));
			if (!overlaps) {
				ranges.push({ start: idx, end, keyword: kw });
			}
		}

		ranges.sort((a, b) => a.start - b.start);

		const out: Segment[] = [];
		let cursor = 0;
		for (const r of ranges) {
			if (r.start > cursor) {
				out.push({ text: text.slice(cursor, r.start) });
			}
			out.push({ text: text.slice(r.start, r.end), keyword: r.keyword });
			cursor = r.end;
		}
		if (cursor < text.length) {
			out.push({ text: text.slice(cursor) });
		}
		return out;
	});
</script>

<div class="space-y-3.5">
	<p class="text-base leading-relaxed text-slate-900 md:text-[17px] md:leading-[1.7] dark:text-slate-100">
		{#each segments as seg}
			{#if seg.keyword}
				{@const meta = KEYWORD_ROLE_META[seg.keyword.peran]}
				<button
					type="button"
					class="inline cursor-pointer rounded px-1 py-0.5 text-left font-semibold transition hover:brightness-95 dark:hover:brightness-115 {meta.highlightClass}"
					title={seg.keyword.catatan_singkat}
					onclick={() => (selectedNote = seg.keyword ?? null)}
				>
					{seg.text}
				</button>
			{:else}
				{seg.text}
			{/if}
		{/each}
	</p>

	{#if active && keywords.length > 0}
		<div class="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-[#0B0F14]">
			<div class="mb-2.5 flex flex-wrap items-center gap-3 text-slate-500 dark:text-slate-400">
				<span class="font-bold tracking-wide text-slate-800 uppercase dark:text-slate-200">
					X-Ray Frasa Kunci
				</span>
				{#each Object.entries(KEYWORD_ROLE_META) as [, meta]}
					<span class="inline-flex items-center gap-1.5">
						<span class="h-2 w-2 rounded-full {meta.dotClass}"></span>
						{meta.label}
					</span>
				{/each}
			</div>

			<div class="space-y-1.5">
				{#each keywords as kw}
					{@const meta = KEYWORD_ROLE_META[kw.peran]}
					<div
						class="flex items-start gap-2 rounded-lg border px-2.5 py-2 transition {selectedNote?.frasa === kw.frasa
							? 'border-teal-400 bg-white dark:border-teal-500/50 dark:bg-[#121820]'
							: 'border-transparent bg-white/70 dark:bg-[#121820]/60'}"
					>
						<span class="mt-1.5 h-2 w-2 shrink-0 rounded-full {meta.dotClass}"></span>
						<div class="text-slate-600 dark:text-slate-300">
							<span class="font-semibold text-slate-900 dark:text-slate-100">"{kw.frasa}"</span>
							<span class="mx-1 text-slate-400">—</span>
							<span>{kw.catatan_singkat}</span>
						</div>
					</div>
				{/each}
			</div>
		</div>
	{/if}
</div>
