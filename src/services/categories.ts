import 'server-only';
import { z } from 'zod';
import { Category, Match, Round, Sport } from '@/models';
import { AppError, onDuplicate } from '@/lib/errors';
import { getEventForAdmin } from './events';
import { assertBranch, guardEvent, inEvent, withTx, type Actor } from './guard';

const name = z.string().trim().min(1).max(100);
const createInput = z.object({ sportId: z.string(), name });
// The sport is fixed once created: rounds and matches depend on the pair.
const patchInput = z.object({ name }).partial();
const dup = onDuplicate('This sport already has a category with that name');

export async function createCategory(actor: Actor, branchId: string, eventId: string, input: unknown) {
  assertBranch(actor, branchId);
  const data = createInput.parse(input);
  return withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(Sport, data.sportId, eventId, s, 'Sport');
    const [doc] = await Category.create([{ ...data, branchId, eventId }], { session: s }).catch(dup);
    return doc.toObject();
  });
}

export async function updateCategory(actor: Actor, branchId: string, eventId: string, categoryId: string, patch: unknown) {
  assertBranch(actor, branchId);
  const data = patchInput.parse(patch);
  return withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(Category, categoryId, eventId, s, 'Category');
    return (await Category.findByIdAndUpdate(categoryId, { $set: data }, { returnDocument: 'after', session: s }).lean().catch(dup))!;
  });
}

export async function removeCategory(actor: Actor, branchId: string, eventId: string, categoryId: string) {
  assertBranch(actor, branchId);
  await withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(Category, categoryId, eventId, s, 'Category');
    if (await Round.exists({ eventId, categoryId }).session(s)) throw new AppError(409, 'This category has rounds. Delete them first.');
    if (await Match.exists({ eventId, categoryId }).session(s)) throw new AppError(409, 'This category has matches. Delete or change them first.');
    await Category.deleteOne({ _id: categoryId, eventId }, { session: s });
  });
}

export async function listCategories(actor: Actor, branchId: string, eventId: string) {
  await getEventForAdmin(actor, branchId, eventId);
  return Category.find({ eventId }).sort({ name: 1 }).lean();
}
