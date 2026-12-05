import { readJson, route } from '@/lib/errors';
import { listPoints, postPoints } from '@/services/points';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/points'>;

/** Ledger, newest first, 50 per page (?page=). Read-only after posting: corrections are new entries. */
export const GET = route(async (req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return listPoints(await requireActor(), branchId, eventId, { page: Number(new URL(req.url).searchParams.get('page')) });
});
/** { houseId, amount (signed, nonzero), reason, requestId }: replaying a requestId returns the same receipt. */
export const POST = route(async (req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return postPoints(await requireActor(), branchId, eventId, await readJson(req));
});
