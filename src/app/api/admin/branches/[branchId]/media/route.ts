import { AppError, route } from '@/lib/errors';
import { MAX_UPLOAD, uploadImage } from '@/services/media';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/media'>;

/** multipart/form-data: `file` (JPEG/PNG/WebP ≤ 4 MB), optional `eventId` (omit for branch-level images). */
export const POST = route(async (req, { params }: Ctx) => {
  const actor = await requireActor();
  // Reject oversized bodies before buffering them.
  if (Number(req.headers.get('content-length') ?? 0) > MAX_UPLOAD + 64 * 1024) throw new AppError(400, 'Image must be 4 MB or smaller');
  const form = await req.formData().catch(() => {
    throw new AppError(400, 'Expected a multipart form');
  });
  const file = form.get('file');
  if (!(file instanceof File)) throw new AppError(400, 'Choose an image to upload');
  const eventId = form.get('eventId');
  return uploadImage(actor, (await params).branchId, typeof eventId === 'string' && eventId ? eventId : null, file);
});
