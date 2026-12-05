import 'server-only';
import { z } from 'zod';
import { Category, Match, Round, Sport } from '@/models';
import type { SportDoc } from '@/models/Sport';
import { AppError, onDuplicate } from '@/lib/errors';
import { slugSchema } from './branches';
import { getEventForAdmin } from './events';
import { assertBranch, assertMedia, guardEvent, inEvent, withTx, type Actor } from './guard';

const sportInput = z.object({
  name: z.string().trim().min(1).max(100),
  slug: slugSchema,
  description: z.string().max(5000).optional(),
  rules: z.string().max(20000).optional(),
  imageMediaId: z.string().min(1).nullable().optional(),
});
const dup = onDuplicate('That slug is already used by another sport in this event');

export async function createSport(actor: Actor, branchId: string, eventId: string, input: unknown) {
  assertBranch(actor, branchId);
  const data = sportInput.omit({ imageMediaId: true }).parse(input);
  return withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    const [doc] = await Sport.create([{ ...data, branchId, eventId }], { session: s }).catch(dup);
    return doc.toObject();
  });
}

export async function updateSport(actor: Actor, branchId: string, eventId: string, sportId: string, patch: unknown) {
  assertBranch(actor, branchId);
  const data = sportInput.partial().parse(patch);
  return withTx(async (s) => {
    const ev = await guardEvent(branchId, eventId, s);
    const sp = await inEvent<SportDoc>(Sport, sportId, eventId, s, 'Sport');
    if (data.slug !== undefined && data.slug !== sp.slug && ev.firstPublishedAt) throw new AppError(400, 'slug cannot change after the event was published');
    if (data.imageMediaId) await assertMedia(data.imageMediaId, branchId, eventId, s);
    return (await Sport.findByIdAndUpdate(sportId, { $set: data }, { returnDocument: 'after', session: s }).lean().catch(dup))!;
  });
}

export async function removeSport(actor: Actor, branchId: string, eventId: string, sportId: string) {
  assertBranch(actor, branchId);
  await withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(Sport, sportId, eventId, s, 'Sport');
    if (await Category.exists({ eventId, sportId }).session(s)) throw new AppError(409, 'This sport has categories. Delete them first.');
    if (await Round.exists({ eventId, sportId }).session(s)) throw new AppError(409, 'This sport has rounds. Delete them first.');
    if (await Match.exists({ eventId, sportId }).session(s)) throw new AppError(409, 'This sport has matches. Delete them first.');
    await Sport.deleteOne({ _id: sportId, eventId }, { session: s });
  });
}

export async function listSports(actor: Actor, branchId: string, eventId: string) {
  await getEventForAdmin(actor, branchId, eventId);
  return Sport.find({ eventId }).sort({ name: 1 }).lean();
}
