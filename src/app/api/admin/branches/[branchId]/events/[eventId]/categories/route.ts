import { readJson, route } from '@/lib/errors';
import { createCategory, listCategories } from '@/services/categories';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/categories'>;

export const GET = route(async (_req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return listCategories(await requireActor(), branchId, eventId);
});
export const POST = route(async (req, { params }: Ctx) => {
  const { branchId, eventId } = await params;
  return createCategory(await requireActor(), branchId, eventId, await readJson(req));
});
