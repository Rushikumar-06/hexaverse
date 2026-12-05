import 'server-only';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { Branch, Media } from '@/models';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { assertSuperAdmin, guardBranch, withTx, type Actor } from './guard';

export const slugSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens').max(60);

export const branchInput = z.object({
  name: z.string().trim().min(1).max(100),
  slug: slugSchema,
  description: z.string().max(2000).optional(),
  logoMediaId: z.string().nullable().optional(),
});
// Logo is set on update only: media must already belong to the branch.
const createInput = branchInput.omit({ logoMediaId: true });
const patchInput = branchInput.omit({ slug: true }).partial();

const dup = (e: unknown) => {
  if ((e as { code?: number })?.code === 11000) throw new AppError(409, 'That slug is already used by another branch');
  throw e;
};

export async function createBranch(actor: Actor, input: unknown) {
  assertSuperAdmin(actor);
  const data = createInput.parse(input);
  await connectDb();
  const b = await Branch.create(data).catch(dup);
  return b.toObject();
}

export async function updateBranch(actor: Actor, branchId: string, patch: unknown) {
  assertSuperAdmin(actor);
  // Branches are public from creation, so the slug (part of shared links) never changes.
  if (patch && typeof patch === 'object' && 'slug' in patch) throw new AppError(400, 'slug cannot change');
  const data = patchInput.parse(patch);
  return withTx(async (s) => {
    await guardBranch(branchId, s);
    if (data.logoMediaId) {
      const ok = isValidObjectId(data.logoMediaId) && (await Media.exists({ _id: data.logoMediaId, branchId, eventId: null }).session(s));
      if (!ok) throw new AppError(404, 'Logo image not found');
    }
    return (await Branch.findByIdAndUpdate(branchId, { $set: data }, { new: true, session: s }).lean())!;
  });
}

export async function getBranch(actor: Actor, branchId: string) {
  assertSuperAdmin(actor);
  await connectDb();
  const b = isValidObjectId(branchId) && (await Branch.findOne({ _id: branchId, deletionState: 'active' }).lean());
  if (!b) throw new AppError(404, 'Not found');
  return b;
}

export async function listBranches(actor: Actor) {
  assertSuperAdmin(actor);
  await connectDb();
  return Branch.find({ deletionState: 'active' }).sort({ name: 1 }).lean();
}
