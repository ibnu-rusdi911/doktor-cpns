// Cloudflare Workers Runtime Types (sinkron dengan wrangler.jsonc)
declare global {
	interface D1Result<T = Record<string, unknown>> {
		results: T[];
		success: boolean;
		meta: Record<string, unknown>;
	}

	interface D1PreparedStatement {
		bind(...values: unknown[]): D1PreparedStatement;
		first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
		run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
		all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
	}

	interface D1Database {
		prepare(query: string): D1PreparedStatement;
		batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
		exec(query: string): Promise<{ count: number; duration: number }>;
	}

	interface KVNamespace {
		get(key: string, options?: 'text'): Promise<string | null>;
		get<T = unknown>(key: string, options: 'json'): Promise<T | null>;
		put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
		delete(key: string): Promise<void>;
	}

	interface Fetcher {
		fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
	}

	interface ExecutionContext {
		waitUntil(promise: Promise<unknown>): void;
		passThroughOnException(): void;
	}

	namespace App {
		interface Locals {
			user: {
				id: string;
				email: string;
				nama: string;
				role: string;
				tier: 'free' | 'supporter';
				emailVerified: boolean;
				diagnosaResetAt: string | null;
			} | null;
			guestId: string;
			effectiveUserId: string;
			guestAnsweredCount: number;
			dailyAnsweredCount: number;
		}
		interface Platform {
			env: {
				DB: D1Database;
				CACHE_KV?: KVNamespace;
				ASSETS?: Fetcher;
				GOOGLE_CLIENT_ID?: string;
				GOOGLE_CLIENT_SECRET?: string;
				RESEND_API_KEY?: string;
				EMAIL_FROM?: string;
				SOCIABUZZ_WEBHOOK_TOKEN?: string;
				SOCIABUZZ_URL?: string;
			};
			context: ExecutionContext;
			caches: CacheStorage;
		}
	}
}

export {};
