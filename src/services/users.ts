import 'server-only';
import bcrypt from 'bcryptjs';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { Branch, RateLimit, User } from '@/models';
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
  // Strict per email+ip; the looser per-email cap stops distributed guessing. An IP this account
  // signed in from in the last 30 days skips the per-email cap, so a botnet can't lock the admin out.
  await hit(`login:${email}:${ip}`, 5, 900);
  if (!(await RateLimit.exists({ key: `login-ok:${email}:${ip}`, expiresAt: { $gt: new Date() } }))) await hit(`login:${email}`, 50, 900);
  await hit(`login-ip:${ip}`, 20, 900);

  const user = await User.findOne({ email }).select('+passwordHash').lean();
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok || !user.active) throw invalid();
  // A Branch Admin whose branch is gone or being deleted gets the same answer as a wrong password.
  if (user.role === 'branch_admin' && !(user.branchId && (await Branch.exists({ _id: user.branchId, deletionState: 'active' })))) throw invalid();

  await resetLimit(`login:${email}:${ip}`);
  await RateLimit.updateOne({ key: `login-ok:${email}:${ip}` }, { $set: { count: 0, expiresAt: new Date(Date.now() + 30 * 86400_000) } }, { upsert: true });
  return { id: String(user._id), sessionVersion: user.sessionVersion };
}

export async function changePassword(userId: string, current: string, next: string) {
  await connectDb();
  if (next.length < 6) throw new AppError(400, 'New password must be at least 6 characters');
  await hit(`pwchange:${userId}`, 5, 900); // stops a stolen session from guessing the current password
  const user = await User.findById(userId).select('+passwordHash').lean();
  if (!user || !user.active) throw new AppError(401, 'Unauthenticated');
  if (!(await bcrypt.compare(current, user.passwordHash))) throw new AppError(400, 'Current password is incorrect');
  await User.updateOne(
    { _id: user._id },
    {
      $set: { passwordHash: await bcrypt.hash(next, BCRYPT_COST) },
      $inc: { sessionVersion: 1 },
    },
  );
  return { email: user.email };
}

// ---- Branch Admin account management (Super Admin only) ----
// Passwords are set explicitly by the Super Admin; there are no temporary passwords.

const password = z.string().min(6, 'Password must be at least 6 characters').max(200);
const adminFilter = (id: string) => {
  if (!isValidObjectId(id)) throw new AppError(404, 'Not found');
  return { _id: id, role: 'branch_admin' as const };
};

const createAdminInput = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().trim().toLowerCase(),
  branchId: z.string(),
  password,
});
const updateAdminInput = z.strictObject({
  name: z.string().trim().min(1).max(100).optional(),
  active: z.boolean().optional(),
  branchId: z.string().optional(),
});

export async function createBranchAdmin(actor: Actor, input: unknown) {
  assertSuperAdmin(actor);
  const { password: pw, ...data } = createAdminInput.parse(input);
  const passwordHash = await bcrypt.hash(pw, BCRYPT_COST);
  const user = await withTx(async (s) => {
    await guardBranch(data.branchId, s); // 404 unless the branch exists and is active
    const [u] = await User.create([{ ...data, role: 'branch_admin', passwordHash }], { session: s }).catch((e) => {
      if (e?.code === 11000) throw new AppError(409, 'An account with that email already exists');
      throw e;
    });
    return u;
  });
  // Re-read so the schema's `select: false` strips passwordHash.
  return { user: (await User.findById(user._id).lean())! };
}

export async function listAdmins(actor: Actor) {
  assertSuperAdmin(actor);
  await connectDb();
  return User.find({ role: 'branch_admin' }).sort({ name: 1 }).lean();
}

/** Super Admin sets a Branch Admin's password; existing sessions end. */
export async function setPassword(actor: Actor, id: string, input: unknown) {
  assertSuperAdmin(actor);
  const { password: pw } = z.object({ password }).parse(input);
  await hit(`reset:${actor.id}`, 10, 3600);
  const u = await User.findOneAndUpdate(adminFilter(id), { $set: { passwordHash: await bcrypt.hash(pw, BCRYPT_COST) }, $inc: { sessionVersion: 1 } });
  if (!u) throw new AppError(404, 'Not found');
  return { ok: true };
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
    return (await User.findOneAndUpdate(filter, { $set: data, ...(revoke && { $inc: { sessionVersion: 1 } }) }, { returnDocument: 'after', session: s }).lean())!;
  });
}
