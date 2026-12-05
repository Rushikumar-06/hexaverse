import { readJson, route } from '@/lib/errors';
import { createEvent, listEvents } from '@/services/events';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/admin/branches/[branchId]/events'>;

export const GET = route(async (_req, { params }: Ctx) => listEvents(await requireActor(), (await params).branchId));
export const POST = route(async (req, { params }: Ctx) => createEvent(await requireActor(), (await params).branchId, await readJson(req)));
