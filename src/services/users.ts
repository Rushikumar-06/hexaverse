import 'server-only';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { User } from '@/models';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { hit, resetLimit } from '@/lib/ratelimit';
import { assertSuperAdmin, guardBranch, withTx, type Actor } from './guard';

export const BCRYPT_COST = 12;
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', BCRYPT_COST);
const invalid = () => new AppError(401, 'Invalid email or password');

export async function verifyLogin(emailRaw: string, password: string, ip: string) {
  await connectDb();
  const email = emailRaw.trim().toLowerCase();
  await hit(`login:${email}`, 5, 900);
  await hit(`login-ip:${ip}`, 20, 900);

  const user = await User.findOne({ email }).select('+passwordHash').lean();
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || !user.active) throw invalid();

  if (user.temporaryPasswordExpiresAt) {
    if (user.temporaryPasswordExpiresAt <= new Date()) throw invalid();
    // Single use: only one login may claim the temporary password.
    const claimed = await User.updateOne(
      { _id: user._id, temporaryPasswordConsumedAt: null },
      { $set: { temporaryPasswordConsumedAt: new Date() } },
    );
    if (claimed.modifiedCount !== 1) throw invalid();
  }
  await resetLimit(`login:${email}`);
  return { id: String(user._id), sessionVersion: user.sessionVersion, mustChangePassword: user.mustChangePassword };
}

export async function changePassword(userId: string, current: string, next: string) {
  await connectDb();
  if (next.length < 12) throw new AppError(400, 'New password must be at least 12 characters');
  const user = await User.findById(userId).select('+passwordHash').lean();
  if (!user || !user.active) throw new AppError(401, 'Unauthenticated');
  if (!(await bcrypt.compare(current, user.passwordHash))) throw new AppError(400, 'Current password is incorrect');
  await User.updateOne(
    { _id: user._id },
    {
      $set: { passwordHash: await bcrypt.hash(next, BCRYPT_COST), mustChangePassword: false, temporaryPasswordExpiresAt: null, temporaryPasswordConsumedAt: null },
      $inc: { sessionVersion: 1 },
    },
  );
  return { email: user.email };
}

// ---- Branch Admin account management (Super Admin only) ----

const TEMP_TTL_MS = 24 * 60 * 60 * 1000;
const adminFilter = (id: string) => {
  if (!isValidObjectId(id)) throw new AppError(404, 'Not found');
  return { _id: id, role: 'branch_admin' as const };
};

async function tempPasswordFields() {
  const temporaryPassword = randomBytes(12).toString('base64url');
  return {
    temporaryPassword,
    fields: {
      passwordHash: await bcrypt.hash(temporaryPassword, BCRYPT_COST),
      mustChangePassword: true,
      temporaryPasswordExpiresAt: new Date(Date.now() + TEMP_TTL_MS),
      temporaryPasswordConsumedAt: null,
    },
  };
}

const createAdminInput = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().trim().toLowerCase(),
  branchId: z.string(),
});
const updateAdminInput = z.strictObject({
  name: z.string().trim().min(1).max(100).optional(),
  active: z.boolean().optional(),
  branchId: z.string().optional(),
});

export async function createBranchAdmin(actor: Actor, input: unknown) {
  assertSuperAdmin(actor);
  const data = createAdminInput.parse(input);
  const { temporaryPassword, fields } = await tempPasswordFields();
  const user = await withTx(async (s) => {
    await guardBranch(data.branchId, s); // 404 unless the branch exists and is active
    const [u] = await User.create([{ ...data, role: 'branch_admin', ...fields }], { session: s }).catch((e) => {
      if (e?.code === 11000) throw new AppError(409, 'An account with that email already exists');
      throw e;
    });
    return u;
  });
  const safe: Partial<ReturnType<typeof user.toObject>> = user.toObject();
  delete safe.passwordHash;
  return { user: safe, temporaryPassword };
}

export async function listAdmins(actor: Actor) {
  assertSuperAdmin(actor);
  await connectDb();
  return User.find({ role: 'branch_admin' }).sort({ name: 1 }).lean();
}

export async function resetPassword(actor: Actor, id: string) {
  assertSuperAdmin(actor);
  await hit(`reset:${actor.id}`, 10, 3600);
  const { temporaryPassword, fields } = await tempPasswordFields();
  const u = await User.findOneAndUpdate(adminFilter(id), { $set: fields, $inc: { sessionVersion: 1 } });
  if (!u) throw new AppError(404, 'Not found');
  return { temporaryPassword };
}

export async function updateAdmin(actor: Actor, id: string, patch: unknown) {
  assertSuperAdmin(actor);
  const data = updateAdminInput.parse(patch);
  const filter = adminFilter(id);
  return withTx(async (s) => {
    if (data.branchId) await guardBranch(data.branchId, s);
    const before = await User.findOne(filter).session(s).lean();
    if (!before) throw new AppError(404, 'Not found');
    // Deactivation or reassignment must end every existing session.
    const revoke = (data.active === false && before.active) || (data.branchId && data.branchId !== String(before.branchId));
    return (await User.findOneAndUpdate(filter, { $set: data, ...(revoke && { $inc: { sessionVersion: 1 } }) }, { new: true, session: s }).lean())!;
  });
}
