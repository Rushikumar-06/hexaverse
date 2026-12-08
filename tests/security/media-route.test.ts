// Review focus 5: unpublish while a visitor holds the image URL → next fetch 404, never cached.
// Published images redirect to Cloudinary with a short shared cache (free-tier load, see route).
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { Event, Media, User } from '@/models';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { mkEvent } from '../helpers/world';

const session = vi.hoisted(() => ({ value: null as null | Record<string, unknown> }));
vi.mock('@/auth', () => ({ auth: async () => session.value }));
vi.mock('@/lib/cloudinary', () => ({ signedUrl: (id: string, w: number) => `https://res.example/${id}?w=${w}` }));

import { GET } from '@/app/api/public/media/[id]/route';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(clearTestDb);
beforeEach(() => { session.value = null; });

const get = (id: string, q = '') => GET(new Request(`http://x/api/public/media/${id}${q}`), { params: Promise.resolve({ id }) });

test('published → cacheable redirect to Cloudinary; unpublished → 404 no-store; width whitelisted', async () => {
  const { b, e } = await mkEvent('a', { publicationState: 'published' });
  const m = await Media.create({ branchId: b, eventId: e, cloudinaryPublicId: 'hexaverse/x', resourceType: 'image', deliveryType: 'authenticated', contentType: 'image/png', byteSize: 3 });
  await Event.updateOne({ _id: e }, { bannerMediaId: m._id });
  const ok = await get(String(m._id), '?w=1280');
  expect(ok.status).toBe(302);
  expect(ok.headers.get('location')).toBe('https://res.example/hexaverse/x?w=1280');
  expect(ok.headers.get('cache-control')).toBe('public, max-age=300, s-maxage=600');
  expect((await get(String(m._id), '?w=9999')).headers.get('location')).toBe('https://res.example/hexaverse/x?w=640');

  await Event.updateOne({ _id: e }, { publicationState: 'draft' });
  const gone = await get(String(m._id));
  expect(gone.status).toBe(404);
  expect(gone.headers.get('cache-control')).toBe('private, no-store');
  expect((await get('garbage')).status).toBe(404);
});

test('branch admin previews a draft image: redirect, never cached', async () => {
  const { b, e } = await mkEvent('a');
  const m = await Media.create({ branchId: b, eventId: e, cloudinaryPublicId: 'hexaverse/d', resourceType: 'image', deliveryType: 'authenticated', contentType: 'image/png', byteSize: 3 });
  expect((await get(String(m._id))).status).toBe(404);
  const u = await User.create({ name: 'A', email: 'a@x.in', role: 'branch_admin', branchId: b, active: true, sessionVersion: 0, passwordHash: 'x' });
  session.value = { uid: String(u._id), sv: 0, at: Date.now() };
  const r = await get(String(m._id));
  expect(r.status).toBe(302);
  expect(r.headers.get('cache-control')).toBe('private, no-store');
});
