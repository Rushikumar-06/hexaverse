import { readJson, route } from '@/lib/errors';
import { requireActor } from '@/services/guard';
import { createVolunteer, listVolunteers } from '@/services/users';

export const GET = route(async () => listVolunteers(await requireActor()));
export const POST = route(async (req) => createVolunteer(await requireActor(), await readJson(req)));
