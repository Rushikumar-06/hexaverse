import { readJson, route } from '@/lib/errors';
import { requireActor } from '@/services/guard';
import { setPassword } from '@/services/users';

// Body: { password }. Super Admin sets the new password directly (no temporary passwords).
export const POST = route(async (req, { params }: RouteContext<'/api/admin/users/[id]/reset-password'>) =>
  setPassword(await requireActor(), (await params).id, await readJson(req)),
);
