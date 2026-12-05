import { readJson, route } from '@/lib/errors';
import { createRound, listRounds } from '@/services/rounds';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/rounds'>;

export const GET = route(async (_req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return listRounds(await requireActor(), branchId, eventId);
});
export const POST = route(async (req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return createRound(await requireActor(), branchId, eventId, await readJson(req));
});
