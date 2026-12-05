import { route } from '@/lib/errors';
import { requireActor } from '@/services/guard';
import { resetPassword } from '@/services/users';

export const POST = route(async (_req, { params }: RouteContext<'/api/admin/users/[id]/reset-password'>) =>
  resetPassword(await requireActor(), (await params).id),
);
