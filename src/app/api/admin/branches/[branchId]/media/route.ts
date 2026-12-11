import { AppError, route } from '@/lib/errors';
import { MAX_UPLOAD, uploadImage } from '@/services/media';
import { assertBranch, requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/media'>;

/** multipart/form-data: `file` (JPEG/PNG/WebP ≤ 4 MB), optional `eventId` (omit for branch-level images). */
export const POST = route(async (req, { params }: Ctx) => {
  const actor = await requireActor();
  const { branchId } = await params;
  assertBranch(actor, branchId, actor.eventId ?? undefined); // out of scope is 403 before the body; the event itself is checked in uploadImage
  // Reject oversized or unsized (chunked) bodies before buffering them.
  const length = Number(req.headers.get('content-length'));
  if (!length) throw new AppError(411, 'Content-Length required');
  if (length > MAX_UPLOAD + 64 * 1024) throw new AppError(400, 'Image must be 4 MB or smaller');
  const form = await req.formData().catch(() => {
    throw new AppError(400, 'Expected a multipart form');
  });
  const file = form.get('file');
  if (!(file instanceof File)) throw new AppError(400, 'Choose an image to upload');
  const eventId = form.get('eventId');
  return uploadImage(actor, branchId, typeof eventId === 'string' && eventId ? eventId : null, file);
});
