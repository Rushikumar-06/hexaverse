import { readJson, route } from '@/lib/errors';
import { requireActor } from '@/services/guard';
import { createBranchAdmin, listAdmins } from '@/services/users';

export const GET = route(async () => listAdmins(await requireActor()));
export const POST = route(async (req) => createBranchAdmin(await requireActor(), await readJson(req)));
