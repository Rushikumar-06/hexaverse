import { readJson, route } from '@/lib/errors';
import { removeRound, updateRound } from '@/services/rounds';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/rounds/[id]'>;

export const PATCH = route(async (req, { params }: Ctx) => {
  const { branchId, eventId, id } = await params;
  return updateRound(await requireActor(), branchId, eventId, id, await readJson(req));
});
export const DELETE = route(async (_req, { params }: Ctx) => {
  const { branchId, eventId, id } = await params;
  return removeRound(await requireActor(), branchId, eventId, id);
});
