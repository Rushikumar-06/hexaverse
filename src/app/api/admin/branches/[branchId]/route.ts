import { readJson, route } from '@/lib/errors';
import { getBranch, updateBranch } from '@/services/branches';
import { deleteBranch } from '@/services/deletion';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]'>;

export const GET = route(async (_req, { params }: Ctx) => getBranch(await requireActor(), (await params).branchId));
export const PATCH = route(async (req, { params }: Ctx) =>
  updateBranch(await requireActor(), (await params).branchId, await readJson(req)),
);
export const DELETE = route(async (_req, { params }: Ctx) => deleteBranch(await requireActor(), (await params).branchId));
