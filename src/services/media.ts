import 'server-only';
import { isValidObjectId } from 'mongoose';
import { Branch, Event, Media } from '@/models';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { destroyAsset, uploadImageBuffer } from '@/lib/cloudinary';
import { assertBranch, guardBranch, guardEvent, withTx, type Actor } from './guard';

export const MAX_UPLOAD = 4 * 1024 * 1024; // Vercel function bodies cap at 4.5 MB

/** Content type from the file's first bytes; the browser-sent type and name are not trusted. */
function sniff(b: Buffer): string | null {
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export async function uploadImage(actor: Actor, branchId: string, eventId: string | null, file: File): Promise<{ id: string }> {
  assertBranch(actor, branchId);
  if (file.size > MAX_UPLOAD) throw new AppError(400, 'Image must be 4 MB or smaller');
  const buf = Buffer.from(await file.arrayBuffer());
  const contentType = sniff(buf);
  if (!contentType) throw new AppError(400, 'Only JPEG, PNG or WebP images are allowed');
  // Cheap scope check first so a bad id never reaches Cloudinary.
  await connectDb();
  const scopeOk = eventId
    ? isValidObjectId(eventId) && isValidObjectId(branchId) && (await Event.exists({ _id: eventId, branchId, deletionState: 'active' }))
    : isValidObjectId(branchId) && (await Branch.exists({ _id: branchId, deletionState: 'active' }));
  if (!scopeOk) throw new AppError(404, 'Not found');

  const { publicId } = await uploadImageBuffer(buf);
  try {
    // The guard serializes this insert against a deletion that started during the upload.
    const media = await withTx(async (s) => {
      if (eventId) await guardEvent(branchId, eventId, s);
      else await guardBranch(branchId, s);
      const [m] = await Media.create(
        [{ branchId, eventId, cloudinaryPublicId: publicId, resourceType: 'image', deliveryType: 'authenticated', contentType, byteSize: buf.length, originalName: file.name.slice(0, 200) }],
        { session: s },
      );
      return m;
    });
    return { id: String(media._id) };
  } catch (e) {
    await destroyAsset(publicId).catch((err) => console.error('orphaned upload', publicId, err));
    throw e;
  }
}

/**
 * Re-checked on every request. Branch media: branch active. Event media: event active and
 * published, or the actor administers that branch.
 */
export async function canServeMedia(mediaId: string, actor: Actor | null): Promise<{ publicId: string } | null> {
  if (!isValidObjectId(mediaId)) return null;
  await connectDb();
  const m = await Media.findOne({ _id: mediaId, pendingDeletion: false }).lean();
  if (!m || !(await Branch.exists({ _id: m.branchId, deletionState: 'active' }))) return null;
  if (m.eventId) {
    const ev = await Event.findOne({ _id: m.eventId, branchId: m.branchId, deletionState: 'active' }).select('publicationState').lean();
    if (!ev) return null;
    const admin = actor && (actor.role === 'super_admin' || actor.branchId === String(m.branchId));
    if (ev.publicationState !== 'published' && !admin) return null;
  }
  return { publicId: m.cloudinaryPublicId };
}
