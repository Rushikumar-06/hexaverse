import { readJson, route } from '@/lib/errors';
import { removeMatch, updateMatch } from '@/services/matches';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/matches/[id]'>;

/** Body must include the `revision` the admin opened; a stale one → 409. Scores, winner and status are saved together. */
export const PATCH = route(async (req, { params }: Ctx) => {
  const { branchId, eventId, id } = await params;
  return updateMatch(await requireActor(), branchId, eventId, id, await readJson(req));
});
export const DELETE = route(async (_req, { params }: Ctx) => {
  const { branchId, eventId, id } = await params;
  return removeMatch(await requireActor(), branchId, eventId, id);
});
