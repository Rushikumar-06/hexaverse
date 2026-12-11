import 'server-only';
import { z } from 'zod';
import { House, Match, PointTransaction } from '@/models';
import type { HouseDoc } from '@/models/House';
import { AppError, onDuplicate } from '@/lib/errors';
import { slugSchema } from './branches';
import { getEventForAdmin } from './events';
import { assertBranch, denyVolunteer, assertMedia, guardEvent, inEvent, withTx, type Actor } from './guard';

const houseInput = z.object({
  name: z.string().trim().min(1).max(100),
  slug: slugSchema,
  colour: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex colour like #1d4ed8'),
  description: z.string().max(2000).optional(),
  logoMediaId: z.string().min(1).nullable().optional(),
});
const dup = onDuplicate('That slug is already used by another house in this event');

export async function createHouse(actor: Actor, branchId: string, eventId: string, input: unknown) {
  assertBranch(actor, branchId, eventId);
  denyVolunteer(actor);
  const data = houseInput.parse(input);
  return withTx(async (s) => {
    // A new house "reaches" 0 now: it takes the next tie-break position (§5.8).
    const ev = await guardEvent(branchId, eventId, s, { pointsSequence: 1 });
    if (data.logoMediaId) await assertMedia(data.logoMediaId, branchId, eventId, s);
    const [h] = await House.create(
      [{ ...data, branchId, eventId, totalPoints: 0, pointsReachedOrder: ev.pointsSequence, pointsReachedAt: new Date() }],
      { session: s },
    ).catch(dup);
    return h.toObject();
  });
}

export async function updateHouse(actor: Actor, branchId: string, eventId: string, houseId: string, patch: unknown) {
  assertBranch(actor, branchId, eventId);
  denyVolunteer(actor);
  const data = houseInput.partial().parse(patch);
  return withTx(async (s) => {
    const ev = await guardEvent(branchId, eventId, s);
    const h = await inEvent<HouseDoc>(House, houseId, eventId, s, 'House');
    if (data.slug !== undefined && data.slug !== h.slug && ev.firstPublishedAt) throw new AppError(400, 'slug cannot change after the event was published');
    if (data.logoMediaId) await assertMedia(data.logoMediaId, branchId, eventId, s);
    return (await House.findByIdAndUpdate(houseId, { $set: data }, { returnDocument: 'after', session: s }).lean().catch(dup))!;
  });
}

export async function removeHouse(actor: Actor, branchId: string, eventId: string, houseId: string) {
  assertBranch(actor, branchId, eventId);
  denyVolunteer(actor);
  await withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(House, houseId, eventId, s, 'House');
    if (await Match.exists({ eventId, $or: [{ house1Id: houseId }, { house2Id: houseId }] }).session(s))
      throw new AppError(409, 'This house is in one or more matches. Delete or change those matches first.');
    // §5.10: a house with ledger history is kept, even at zero.
    if (await PointTransaction.exists({ eventId, houseId }).session(s)) throw new AppError(409, 'This house has points history and cannot be deleted.');
    await House.deleteOne({ _id: houseId, eventId }, { session: s });
  });
}

export async function listHouses(actor: Actor, branchId: string, eventId: string) {
  await getEventForAdmin(actor, branchId, eventId);
  return House.find({ eventId }).sort({ name: 1 }).lean();
}
