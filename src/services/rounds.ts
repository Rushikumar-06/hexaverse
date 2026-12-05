import 'server-only';
import { z } from 'zod';
import { Category, Match, Round, Sport } from '@/models';
import type { CategoryDoc } from '@/models/Category';
import { AppError, onDuplicate } from '@/lib/errors';
import { getEventForAdmin } from './events';
import { assertBranch, guardEvent, inEvent, withTx, type Actor } from './guard';

const fields = { name: z.string().trim().min(1).max(100), displayOrder: z.number().int().min(0).max(10000).nullable().optional() };
const createInput = z.object({ sportId: z.string(), categoryId: z.string().nullable().optional(), ...fields });
// Sport and category are fixed once created: matches depend on them.
const patchInput = z.object(fields).partial();
const dup = onDuplicate('A round with that name already exists here');

export async function createRound(actor: Actor, branchId: string, eventId: string, input: unknown) {
  assertBranch(actor, branchId);
  const data = createInput.parse(input);
  return withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(Sport, data.sportId, eventId, s, 'Sport');
    if (data.categoryId) {
      const c = await inEvent<CategoryDoc>(Category, data.categoryId, eventId, s, 'Category');
      if (String(c.sportId) !== data.sportId) throw new AppError(400, 'That category belongs to a different sport');
    }
    const [doc] = await Round.create([{ ...data, categoryId: data.categoryId ?? null, branchId, eventId }], { session: s }).catch(dup);
    return doc.toObject();
  });
}

export async function updateRound(actor: Actor, branchId: string, eventId: string, roundId: string, patch: unknown) {
  assertBranch(actor, branchId);
  const data = patchInput.parse(patch);
  return withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(Round, roundId, eventId, s, 'Round');
    return (await Round.findByIdAndUpdate(roundId, { $set: data }, { returnDocument: 'after', session: s }).lean().catch(dup))!;
  });
}

export async function removeRound(actor: Actor, branchId: string, eventId: string, roundId: string) {
  assertBranch(actor, branchId);
  await withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(Round, roundId, eventId, s, 'Round');
    if (await Match.exists({ eventId, roundId }).session(s)) throw new AppError(409, 'This round has matches. Delete or change them first.');
    await Round.deleteOne({ _id: roundId, eventId }, { session: s });
  });
}

/** displayOrder ascending with unset last, then name. */
export async function listRounds(actor: Actor, branchId: string, eventId: string) {
  await getEventForAdmin(actor, branchId, eventId);
  const rounds = await Round.find({ eventId }).sort({ name: 1 }).lean();
  return rounds.sort((a, b) => (a.displayOrder ?? Infinity) - (b.displayOrder ?? Infinity));
}
