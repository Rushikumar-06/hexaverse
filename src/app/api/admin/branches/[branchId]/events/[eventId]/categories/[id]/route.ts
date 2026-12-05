import { readJson, route } from '@/lib/errors';
import { removeCategory, updateCategory } from '@/services/categories';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events/[eventId]/categories/[id]'>;

export const PATCH = route(async (req, { params }: Ctx) => {
  const { branchId, eventId, id } = await params;
  return updateCategory(await requireActor(), branchId, eventId, id, await readJson(req));
});
export const DELETE = route(async (_req, { params }: Ctx) => {
  const { branchId, eventId, id } = await params;
  return removeCategory(await requireActor(), branchId, eventId, id);
});
