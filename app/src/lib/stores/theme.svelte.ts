import { browser } from '$app/environment';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'doktor_cpns_theme';

class ThemeStore {
	mode = $state<ThemeMode>('light');

	init() {
		if (!browser) return;
		const isDark = document.documentElement.classList.contains('dark');
		this.mode = isDark ? 'dark' : 'light';
	}

	toggle() {
		this.set(this.mode === 'dark' ? 'light' : 'dark');
	}

	set(next: ThemeMode) {
		this.mode = next;
		if (!browser) return;
		const isDark = next === 'dark';
		document.documentElement.classList.toggle('dark', isDark);
		document.documentElement.style.colorScheme = next;
		try {
			localStorage.setItem(STORAGE_KEY, next);
		} catch {
			// Ignore storage restrictions
		}
	}
}

export const themeStore = new ThemeStore();
