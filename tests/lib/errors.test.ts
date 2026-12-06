import { expect, test, vi } from 'vitest';
import { z } from 'zod';
import { AppError, route } from '@/lib/errors';

const req = (method = 'GET', origin?: string) =>
  new Request('http://localhost:3000/api/x', { method, headers: origin ? { origin } : {} });

test('returns handler result as JSON 200', async () => {
  const res = await route(async () => ({ ok: 1 }))(req(), {});
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: 1 });
});

test('AppError maps to its status', async () => {
  const res = await route(async () => { throw new AppError(404, 'Not found'); })(req(), {});
  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: 'Not found' });
});

test('ZodError → 400 with issues', async () => {
  const res = await route(async () => z.object({ a: z.string() }).parse({}))(req(), {});
  expect(res.status).toBe(400);
  expect((await res.json()).issues).toHaveLength(1);
});

test('Mongo duplicate key → 409', async () => {
  const res = await route(async () => { throw Object.assign(new Error('E11000'), { code: 11000 }); })(req(), {});
  expect(res.status).toBe(409);
});

test('unknown error → 500 without internals', async () => {
  const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
  const res = await route(async () => { throw new Error('db password leaked'); })(req(), {});
  expect(res.status).toBe(500);
  const text = await res.text();
  expect(text).toBe(JSON.stringify({ error: 'Internal error' }));
  spy.mockRestore();
});

test('cross-origin POST → 403 and handler not called', async () => {
  const h = vi.fn(async () => ({}));
  expect((await route(h)(req('POST', 'https://evil.test'), {})).status).toBe(403);
  expect((await route(h)(req('POST'), {})).status).toBe(403); // missing Origin also rejected
  expect(h).not.toHaveBeenCalled();
  expect((await route(h)(req('POST', 'http://localhost:3000'), {})).status).toBe(200);
});

test('APP_ORIGIN with trailing slash still matches the browser Origin', async () => {
  const prev = process.env.APP_ORIGIN;
  process.env.APP_ORIGIN = 'http://localhost:3000/';
  try {
    expect((await route(async () => ({}))(req('POST', 'http://localhost:3000'), {})).status).toBe(200);
  } finally {
    process.env.APP_ORIGIN = prev;
  }
});

test('writes from this Vercel deployment URL are allowed; other origins are not', async () => {
  vi.stubEnv('VERCEL_URL', 'hexaverse-abc123.vercel.app');
  const ok = await route(async () => ({ ok: 1 }))(req('POST', 'https://hexaverse-abc123.vercel.app'), {});
  expect(ok.status).toBe(200);
  expect((await route(async () => ({ ok: 1 }))(req('POST', 'https://other.vercel.app'), {})).status).toBe(403);
  vi.unstubAllEnvs();
});
