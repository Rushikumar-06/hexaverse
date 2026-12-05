// Review focus 5: unpublish while a visitor holds the image URL → next fetch 404, never cached.
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { Event, Media } from '@/models';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { mkEvent } from '../helpers/world';

vi.mock('@/auth', () => ({ auth: async () => null }));
vi.mock('@/lib/cloudinary', () => ({ signedUrl: (id: string, w: number) => `https://res.example/${id}?w=${w}` }));

import { GET } from '@/app/api/public/media/[id]/route';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);
const fetchMock = vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/webp' } }));
beforeEach(() => vi.stubGlobal('fetch', fetchMock));
afterEach(() => vi.unstubAllGlobals());

const get = (id: string, q = '') => GET(new Request(`http://x/api/public/media/${id}${q}`), { params: Promise.resolve({ id }) });

test('published → bytes with private no-store; unpublished → 404 no-store; width whitelisted', async () => {
  const { b, e } = await mkEvent('a', { publicationState: 'published' });
  const m = await Media.create({ branchId: b, eventId: e, cloudinaryPublicId: 'hexaverse/x', resourceType: 'image', deliveryType: 'authenticated', contentType: 'image/png', byteSize: 3 });
  await Event.updateOne({ _id: e }, { bannerMediaId: m._id });
  const ok = await get(String(m._id), '?w=1280');
  expect(ok.status).toBe(200);
  expect(ok.headers.get('cache-control')).toBe('private, no-store');
  expect(ok.headers.get('content-type')).toBe('image/webp');
  expect(new Uint8Array(await ok.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
  expect(fetchMock).toHaveBeenLastCalledWith('https://res.example/hexaverse/x?w=1280');
  await get(String(m._id), '?w=9999');
  expect(fetchMock).toHaveBeenLastCalledWith('https://res.example/hexaverse/x?w=640');

  await Event.updateOne({ _id: e }, { publicationState: 'draft' });
  const gone = await get(String(m._id));
  expect(gone.status).toBe(404);
  expect(gone.headers.get('cache-control')).toBe('private, no-store');
  expect((await get('garbage')).status).toBe(404);
});
