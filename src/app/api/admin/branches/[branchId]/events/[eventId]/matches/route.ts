import { readJson, route } from '@/lib/errors';
import { createMatch, listMatchesAdmin } from '@/services/matches';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/matches'>;

/** Filters as query params: sportId, categoryId, roundId, houseId, status, date (YYYY-MM-DD). */
export const GET = route(async (req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return listMatchesAdmin(await requireActor(), branchId, eventId, Object.fromEntries(new URL(req.url).searchParams));
});
export const POST = route(async (req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return createMatch(await requireActor(), branchId, eventId, await readJson(req));
});
