import { readJson, route } from '@/lib/errors';
import { getBranch, updateBranch } from '@/services/branches';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]'>;

export const GET = route(async (_req, { params }: Ctx) => getBranch(await requireActor(), (await params).branchId));
export const PATCH = route(async (req, { params }: Ctx) =>
  updateBranch(await requireActor(), (await params).branchId, await readJson(req)),
);
// DELETE is wired in Task 14 (cascading deletion).
