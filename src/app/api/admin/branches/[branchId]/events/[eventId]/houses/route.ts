import { readJson, route } from '@/lib/errors';
import { createHouse, listHouses } from '@/services/houses';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/houses'>;

export const GET = route(async (_req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return listHouses(await requireActor(), branchId, eventId);
});
export const POST = route(async (req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return createHouse(await requireActor(), branchId, eventId, await readJson(req));
});
