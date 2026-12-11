import { GoogleGenAI } from '@google/genai';

export const DEFAULT_DELAY_MS = Number(process.env.GEMINI_DELAY_MS || 6500);
export const MAX_RETRIES = Number(process.env.GEMINI_MAX_RETRIES || 5);

export function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableError(err) {
	const status = err?.status ?? err?.code ?? err?.error?.code;
	const msg = String(err?.message ?? err ?? '');
	return (
		status === 503 ||
		status === 429 ||
		status === 500 ||
		msg.includes('503') ||
		msg.includes('429') ||
		msg.includes('UNAVAILABLE') ||
		msg.includes('RESOURCE_EXHAUSTED') ||
		msg.includes('high demand') ||
		msg.includes('fetch failed')
	);
}

/**
 * Pemanggil Gemini API tahan banting untuk Free Tier:
 * - Exponential backoff + jitter untuk 503 (high demand) & 429 (rate limit)
 * - Fallback otomatis ke model cadangan jika model utama sedang padat
 * - Pacing/jeda antar request agar aman di batas RPM Free Tier
 */
export async function generateWithResilience({
	ai,
	models,
	contents,
	config,
	label = 'request'
}) {
	const uniqueModels = [...new Set(models.filter(Boolean))];
	let lastErr = null;

	for (const model of uniqueModels) {
		for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
			try {
				const res = await ai.models.generateContent({
					model,
					contents,
					config
				});
				return { response: res, usedModel: model };
			} catch (err) {
				lastErr = err;
				if (!isRetryableError(err)) {
					throw err;
				}
				const baseSec = Math.min(60, 5 * Math.pow(2, attempt - 1));
				const jitterMs = Math.floor(Math.random() * 1500);
				const waitMs = baseSec * 1000 + jitterMs;
				const status = err?.status ?? '503/429';

				if (attempt < MAX_RETRIES) {
					console.warn(
						`  ⏳ [${label}] ${model} kena ${status} (percobaan ${attempt}/${MAX_RETRIES}). Tunggu ${(waitMs / 1000).toFixed(1)} dtk...`
					);
					await sleep(waitMs);
				} else {
					console.warn(
						`  ⚠ [${label}] ${model} masih padat setelah ${MAX_RETRIES}× coba. Beralih ke model fallback jika tersedia...`
					);
				}
			}
		}
	}

	throw lastErr;
}

export function createGeminiClient(apiKey) {
	return new GoogleGenAI({ apiKey });
}
