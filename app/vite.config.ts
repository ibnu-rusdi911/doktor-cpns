import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, '.', '');
	const hmrClientPort = env.VITE_HMR_CLIENT_PORT ? Number(env.VITE_HMR_CLIENT_PORT) : undefined;

	return {
		plugins: [tailwindcss(), sveltekit()],
		build: {
			// Matikan sourcemap di produksi agar kode sumber TypeScript/Svelte asli tidak terekspos di DevTools
			sourcemap: false
		},
		server: {
			host: '0.0.0.0',
			port: 5173,
			strictPort: true,
			hmr: hmrClientPort ? { clientPort: hmrClientPort } : undefined,
			watch: {
				// Jangan pernah trigger reload saat SQLite D1 lokal (.wrangler) menulis data
				ignored: ['**/.wrangler/**', '**/.svelte-kit/**', '**/node_modules/**']
			}
		}
	};
});
