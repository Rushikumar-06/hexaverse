import { readJson, route } from '@/lib/errors';
import { getEventForAdmin, updateEvent } from '@/services/events';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]'>;

export const GET = route(async (_req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return getEventForAdmin(await requireActor(), branchId, eventId);
});
export const PATCH = route(async (req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return updateEvent(await requireActor(), branchId, eventId, await readJson(req));
});
