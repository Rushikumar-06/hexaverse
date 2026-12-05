import { readJson, route } from '@/lib/errors';
import { removeAnnouncement, updateAnnouncement } from '@/services/announcements';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/announcements/[id]'>;

export const PATCH = route(async (req, { params }: Ctx) => {
  const { branchId, eventId, id } = await params;
  return updateAnnouncement(await requireActor(), branchId, eventId, id, await readJson(req));
});
export const DELETE = route(async (_req, { params }: Ctx) => {
  const { branchId, eventId, id } = await params;
  return removeAnnouncement(await requireActor(), branchId, eventId, id);
});
