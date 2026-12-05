import { readJson, route } from '@/lib/errors';
import { createSport, listSports } from '@/services/sports';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/sports'>;

export const GET = route(async (_req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return listSports(await requireActor(), branchId, eventId);
});
export const POST = route(async (req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return createSport(await requireActor(), branchId, eventId, await readJson(req));
});
