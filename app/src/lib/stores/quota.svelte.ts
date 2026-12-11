/**
 * Reactive client-side quota state agar badge sisa kuota gratis di navbar
 * ikut ter-update tanpa perlu memanggil invalidateAll() yang mengacak ulang soal.
 */
class QuotaStore {
	remaining = $state<number | null>(null);

	sync(val: number | null) {
		this.remaining = val;
	}
}

export const quotaStore = new QuotaStore();
