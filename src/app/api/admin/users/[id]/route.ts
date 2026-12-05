import { readJson, route } from '@/lib/errors';
import { requireActor } from '@/services/guard';
import { updateAdmin } from '@/services/users';

export const PATCH = route(async (req, { params }: RouteContext<'/api/admin/users/[id]'>) =>
  updateAdmin(await requireActor(), (await params).id, await readJson(req)),
);
