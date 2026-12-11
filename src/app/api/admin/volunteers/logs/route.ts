import { route } from '@/lib/errors';
import { requireActor } from '@/services/guard';
import { deleteOldVolunteerLogs } from '@/services/users';

export const DELETE = route(async () => deleteOldVolunteerLogs(await requireActor()));
