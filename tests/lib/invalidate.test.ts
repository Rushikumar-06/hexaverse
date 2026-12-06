import { beforeEach, expect, test, vi } from 'vitest';
import { revalidateTag } from 'next/cache';
import { after } from 'next/server';
import { AppError, route } from '@/lib/errors';
import { eventTag, PUBLIC_TAG, tagsForWrite } from '@/lib/invalidate';

const B = '/api/admin/branches/b1';
const E = `${B}/events/e1`;

test('tagsForWrite: branch/event writes purge public lists, child writes only their event', () => {
  expect(tagsForWrite('/api/admin/branches')).toEqual([PUBLIC_TAG]);
  expect(tagsForWrite(B)).toEqual([PUBLIC_TAG]);
  expect(tagsForWrite(`${B}/media`)).toEqual([PUBLIC_TAG]);
  expect(tagsForWrite(`${B}/events`)).toEqual([PUBLIC_TAG]);
  expect(tagsForWrite(E)).toEqual([PUBLIC_TAG, eventTag('e1')]);
  for (const child of ['points', 'matches', 'matches/m1', 'houses/h1', 'sports', 'announcements/a1'])
    expect(tagsForWrite(`${E}/${child}`)).toEqual([eventTag('e1')]);
  expect(tagsForWrite('/api/admin/users/u1')).toEqual([]);
});

const post = (path: string) => new Request(`http://localhost:3000${path}`, { method: 'POST', headers: { origin: 'http://localhost:3000' } });
beforeEach(() => {
  vi.mocked(revalidateTag).mockClear();
  vi.mocked(after).mockClear();
});

test('route purges after a successful write, with expire 0', async () => {
  await route(async () => ({ ok: 1 }))(post(`${E}/points`), {});
  expect(revalidateTag).toHaveBeenCalledWith(eventTag('e1'), { expire: 0 });
});

test('purges again after in-flight reads finish (a read that began before the commit cannot stick)', async () => {
  vi.useFakeTimers();
  await route(async () => ({ ok: 1 }))(post(`${E}/points`), {});
  expect(revalidateTag).toHaveBeenCalledTimes(1);
  const task = vi.mocked(after).mock.calls[0][0] as () => Promise<void>;
  const done = task();
  await vi.advanceTimersByTimeAsync(5000);
  await done;
  expect(revalidateTag).toHaveBeenCalledTimes(2);
  expect(revalidateTag).toHaveBeenLastCalledWith(eventTag('e1'), { expire: 0 });
  vi.useRealTimers();
});

test('rejected writes (4xx) and reads never purge', async () => {
  await route(async () => { throw new AppError(401, 'Unauthenticated'); })(post(E), {});
  await route(async () => ({}))(new Request(`http://localhost:3000${E}`), {});
  await route(async () => ({}))(new Request(`http://localhost:3000${E}`, { method: 'POST', headers: { origin: 'https://evil.example' } }), {});
  expect(revalidateTag).not.toHaveBeenCalled();
  expect(after).not.toHaveBeenCalled();
});

test('an unexpected failure part-way still purges (e.g. deletion cleanup)', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const res = await route(async () => { throw new Error('boom'); })(post(E), {});
  expect(res.status).toBe(500);
  expect(revalidateTag).toHaveBeenCalledWith(PUBLIC_TAG, { expire: 0 });
});
