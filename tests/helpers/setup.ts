// Env defaults for tests only; real values come from .env.
process.env.AUTH_SECRET ??= 'test-secret-test-secret-test-secret';
process.env.APP_ORIGIN ??= 'http://localhost:3000';
process.env.MONGODB_URI ??= 'mongodb://placeholder';
process.env.CLOUDINARY_CLOUD_NAME ??= 'test';
process.env.CLOUDINARY_API_KEY ??= 'test';
process.env.CLOUDINARY_API_SECRET ??= 'test';

// next/cache needs a Next.js request context. Tests get a pass-through cache that always returns the
// cache-hit shape (JSON: ObjectId/Date → string; a real miss returns raw values), and spies for purges.
import { vi } from 'vitest';
vi.mock('next/cache', () => ({
  unstable_cache: (fn: (...a: unknown[]) => Promise<unknown>) => async (...a: unknown[]) => JSON.parse(JSON.stringify(await fn(...a)) ?? 'null'),
  revalidateTag: vi.fn(),
}));
vi.mock('next/server', async (orig) => ({ ...(await orig<object>()), after: vi.fn() }));
