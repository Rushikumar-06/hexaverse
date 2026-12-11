import 'server-only';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { Event, Match } from '@/models';
import { connectDb } from '@/lib/db';
import { AppError, onDuplicate } from '@/lib/errors';
import { kolkataStart, nextDay } from '@/lib/time';
import { slugSchema } from './branches';
import { assertBranch, denyVolunteer, assertMedia, guardBranch, guardEvent, withTx, type Actor } from './guard';

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .refine((s) => !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s), 'Not a real date');

const eventInput = z.object({
  name: z.string().trim().min(1).max(150),
  slug: slugSchema,
  description: z.string().max(5000).optional(),
  startDate: dateSchema,
  endDate: dateSchema,
  publicationState: z.enum(['draft', 'published']).optional(),
  lifecycleStatus: z.enum(['upcoming', 'ongoing', 'completed']).optional(),
  bannerMediaId: z.string().min(1).nullable().optional(),
});
// Banner is set on update only: the image must already belong to this event.
const createInput = eventInput.omit({ bannerMediaId: true });
const patchInput = eventInput.partial();
const EVENT_FIELDS = 'branchId name slug description bannerMediaId startDate endDate publicationState lifecycleStatus firstPublishedAt pointsSequence deletionState guardVersion createdAt updatedAt __v';

const badDates = () => new AppError(400, 'End date must be on or after the start date');
const dup = onDuplicate('That slug is already used by another event in this branch');


export async function createEvent(actor: Actor, branchId: string, input: unknown) {
  assertBranch(actor, branchId);
  const data = createInput.parse(input);
  if (data.endDate < data.startDate) throw badDates();
  return withTx(async (s) => {
    await guardBranch(branchId, s);
    const firstPublishedAt = data.publicationState === 'published' ? new Date() : null;
    const [ev] = await Event.create([{ ...data, branchId, firstPublishedAt }], { session: s }).catch(dup);
    return ev.toObject();
  });
}

export async function updateEvent(actor: Actor, branchId: string, eventId: string, patch: unknown) {
  assertBranch(actor, branchId, eventId);
  denyVolunteer(actor);
  const data = patchInput.parse(patch);
  return withTx(async (s) => {
    const ev = await guardEvent(branchId, eventId, s);
    const start = data.startDate ?? ev.startDate;
    const end = data.endDate ?? ev.endDate;
    if (end < start) throw badDates();
    // Published slugs are part of shared links.
    if (data.slug !== undefined && data.slug !== ev.slug && ev.firstPublishedAt) throw new AppError(400, 'slug cannot change after the event was published');
    if (data.startDate || data.endDate) {
      const outside = await Match.countDocuments({
        eventId,
        $or: [{ scheduledAt: { $lt: kolkataStart(start) } }, { scheduledAt: { $gte: kolkataStart(nextDay(end)) } }],
      }).session(s);
      if (outside) throw new AppError(409, `${outside} match${outside === 1 ? ' is' : 'es are'} scheduled outside the new dates. Move or delete ${outside === 1 ? 'it' : 'them'} first.`);
    }
    if (data.bannerMediaId) await assertMedia(data.bannerMediaId, branchId, eventId, s);
    const set: Record<string, unknown> = { ...data };
    if (data.publicationState === 'published' && !ev.firstPublishedAt) set.firstPublishedAt = new Date();
    return (await Event.findByIdAndUpdate(eventId, { $set: set }, { returnDocument: 'after', session: s }).select(EVENT_FIELDS).lean().catch(dup))!;
  });
}

export async function listEvents(actor: Actor, branchId: string) {
  assertBranch(actor, branchId);
  await connectDb();
  return Event.find({ branchId, deletionState: 'active' }).sort({ startDate: -1, name: 1 }).select(EVENT_FIELDS).lean();
}

export async function getEventForAdmin(actor: Actor, branchId: string, eventId: string) {
  assertBranch(actor, branchId, eventId);
  await connectDb();
  const ev = isValidObjectId(branchId) && isValidObjectId(eventId) && (await Event.findOne({ _id: eventId, branchId, deletionState: 'active' }).select(EVENT_FIELDS).lean());
  if (!ev) throw new AppError(404, 'Not found');
  return ev;
}
