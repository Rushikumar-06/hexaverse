import { readJson, route } from '@/lib/errors';
import { createAnnouncement, listAnnouncements } from '@/services/announcements';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/announcements'>;

export const GET = route(async (_req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return listAnnouncements(await requireActor(), branchId, eventId);
});
export const POST = route(async (req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return createAnnouncement(await requireActor(), branchId, eventId, await readJson(req));
});
