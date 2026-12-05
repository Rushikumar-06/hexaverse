import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import { Event, Media } from '@/models';
import { clearTestDb, startTestDb, stopTestDb } from '../helpers/db';
import { admin, mkEvent, oid, sa } from '../helpers/world';

const cld = vi.hoisted(() => ({ uploads: [] as Buffer[], destroyed: [] as string[], failUpload: false }));
vi.mock('@/lib/cloudinary', () => ({
  uploadImageBuffer: async (buf: Buffer) => {
    if (cld.failUpload) throw new Error('cloudinary down');
    cld.uploads.push(buf);
    return { publicId: `hexaverse/${cld.uploads.length}` };
  },
  destroyAsset: async (id: string) => void cld.destroyed.push(id),
  signedUrl: (id: string, w: number) => `https://res.example/${id}?w=${w}`,
}));

import { canServeMedia, uploadImage } from '@/services/media';

beforeAll(startTestDb);
afterAll(stopTestDb);
beforeEach(async () => {
  await clearTestDb();
  Object.assign(cld, { uploads: [], destroyed: [], failUpload: false });
});

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WEBPVP8 ')]);
const file = (bytes: Buffer, name = 'a.png', type = 'image/png') => new File([new Uint8Array(bytes)], name, { type });

test('uploads PNG, JPEG and WebP; stores authenticated media with detected type', async () => {
  const { b, e } = await mkEvent();
  for (const [bytes, type] of [[PNG, 'image/png'], [JPEG, 'image/jpeg'], [WEBP, 'image/webp']] as const) {
    const { id } = await uploadImage(admin(b), b, e, file(bytes, 'x.bin', 'application/octet-stream'));
    expect(await Media.findById(id).lean()).toMatchObject({ contentType: type, deliveryType: 'authenticated', resourceType: 'image', pendingDeletion: false });
  }
  expect(cld.uploads).toHaveLength(3);
});

test('over 4 MB → 400, nothing uploaded', async () => {
  const { b, e } = await mkEvent();
  const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);
  await expect(uploadImage(sa, b, e, file(big))).rejects.toMatchObject({ status: 400 });
  expect(cld.uploads).toHaveLength(0);
});

test('non-image bytes named .png → 400', async () => {
  const { b, e } = await mkEvent();
  await expect(uploadImage(sa, b, e, file(Buffer.from('MZ\x90\x00 this is an exe'), 'logo.png'))).rejects.toMatchObject({ status: 400 });
  await expect(uploadImage(sa, b, e, file(Buffer.from('<svg/>'), 'x.svg', 'image/svg+xml'))).rejects.toMatchObject({ status: 400 });
  expect(cld.uploads).toHaveLength(0);
});

test('branch admin B uploading to branch A → 403; event of another branch → 404', async () => {
  const A = await mkEvent('a');
  const B = await mkEvent('b');
  await expect(uploadImage(admin(B.b), A.b, A.e, file(PNG))).rejects.toMatchObject({ status: 403 });
  await expect(uploadImage(sa, B.b, A.e, file(PNG))).rejects.toMatchObject({ status: 404 });
  expect(cld.uploads).toHaveLength(0);
});

test('Cloudinary failure → no Media row', async () => {
  const { b, e } = await mkEvent();
  cld.failUpload = true;
  await expect(uploadImage(sa, b, e, file(PNG))).rejects.toThrow();
  expect(await Media.countDocuments()).toBe(0);
});

test('event deleted between upload and save → asset destroyed, 404', async () => {
  const { b, e } = await mkEvent();
  const { uploadImage: up } = await import('@/services/media');
  const done = up(sa, b, e, file(PNG)).then(() => null, (err) => err);
  await Event.updateOne({ _id: e }, { deletionState: 'deleting' });
  expect(await done).toMatchObject({ status: 404 });
  expect(cld.destroyed).toHaveLength(cld.uploads.length);
});

test('draft event media hidden from anonymous; visible after publish; hidden again after unpublish', async () => {
  const { b, e } = await mkEvent();
  const { id } = await uploadImage(sa, b, e, file(PNG));
  await Event.updateOne({ _id: e }, { bannerMediaId: id });
  expect(await canServeMedia(id, null)).toBeNull();
  expect(await canServeMedia(id, admin(b))).toEqual({ publicId: 'hexaverse/1' });
  expect(await canServeMedia(id, admin(oid()))).toBeNull();
  await Event.updateOne({ _id: e }, { publicationState: 'published' });
  expect(await canServeMedia(id, null)).toEqual({ publicId: 'hexaverse/1' });
  await Event.updateOne({ _id: e }, { publicationState: 'draft' });
  expect(await canServeMedia(id, null)).toBeNull();
});

test('branch-level media is public while the branch is active; pending deletion and bad ids → null', async () => {
  const { b } = await mkEvent();
  const { id } = await uploadImage(sa, b, null, file(PNG));
  const { Branch } = await import('@/models');
  await Branch.updateOne({ _id: b }, { logoMediaId: id });
  expect(await canServeMedia(id, null)).toEqual({ publicId: 'hexaverse/1' });
  await Media.updateOne({ _id: id }, { pendingDeletion: true });
  expect(await canServeMedia(id, null)).toBeNull();
  expect(await canServeMedia('nope', null)).toBeNull();
  expect(await canServeMedia(oid(), null)).toBeNull();
});

test('public only while referenced: unused, replaced or removed images → null for visitors, admins still see them', async () => {
  const { House } = await import('@/models');
  const { b, e } = await mkEvent('a', { publicationState: 'published' });
  const first = (await uploadImage(sa, b, e, file(PNG))).id;
  const second = (await uploadImage(sa, b, e, file(PNG))).id;
  expect(await canServeMedia(first, null)).toBeNull(); // uploaded, never used
  expect(await canServeMedia(first, admin(b))).toEqual({ publicId: 'hexaverse/1' });
  await Event.updateOne({ _id: e }, { bannerMediaId: first });
  expect(await canServeMedia(first, null)).toEqual({ publicId: 'hexaverse/1' });
  await Event.updateOne({ _id: e }, { bannerMediaId: second }); // replaced
  expect(await canServeMedia(first, null)).toBeNull();
  const h = await House.create({ branchId: b, eventId: e, name: 'R', slug: 'r', colour: '#000000', logoMediaId: first });
  expect(await canServeMedia(first, null)).toEqual({ publicId: 'hexaverse/1' });
  await House.updateOne({ _id: h._id }, { logoMediaId: null }); // removed
  expect(await canServeMedia(first, null)).toBeNull();
});
