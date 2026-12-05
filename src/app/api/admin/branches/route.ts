import { readJson, route } from '@/lib/errors';
import { createBranch, listBranches } from '@/services/branches';
import { requireActor } from '@/services/guard';

export const GET = route(async () => listBranches(await requireActor()));
export const POST = route(async (req) => createBranch(await requireActor(), await readJson(req)));
