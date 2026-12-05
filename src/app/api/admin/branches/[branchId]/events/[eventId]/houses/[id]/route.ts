import { readJson, route } from '@/lib/errors';
import { removeHouse, updateHouse } from '@/services/houses';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/houses/[id]'>;

export const PATCH = route(async (req, { params }: Ctx) => {
  const { branchId, eventId, id } = await params;
  return updateHouse(await requireActor(), branchId, eventId, id, await readJson(req));
});
export const DELETE = route(async (_req, { params }: Ctx) => {
  const { branchId, eventId, id } = await params;
  return removeHouse(await requireActor(), branchId, eventId, id);
});
