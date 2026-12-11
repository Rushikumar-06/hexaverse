import 'server-only';
import bcrypt from 'bcryptjs';
import { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { Event, RateLimit, User, VolunteerLog } from '@/models';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { hit, resetLimit } from '@/lib/ratelimit';
import { assertSuperAdmin, guardBranch, guardEvent, scopeActive, withTx, type Actor } from './guard';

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
  // A Branch Admin / Volunteer whose branch or event is gone gets the same answer as a wrong password.
  if (!(await scopeActive(user))) throw invalid();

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
/** Accounts this actor may manage: Super Admin → admins + volunteers; Branch Admin → own branch's volunteers. */
const manageableFilter = (actor: Actor, id: string) => {
  if (!isValidObjectId(id)) throw new AppError(404, 'Not found');
  if (actor.role === 'super_admin') return { _id: id, role: { $in: ['branch_admin', 'volunteer'] as ('branch_admin' | 'volunteer')[] } };
  if (actor.role === 'branch_admin') return { _id: id, role: 'volunteer' as const, branchId: actor.branchId };
  throw new AppError(403, 'Forbidden');
};
/** Out of scope for a Branch Admin is 403 (as before volunteers existed); for Super Admin it really is missing. */
const noAccount = (actor: Actor) => (actor.role === 'super_admin' ? new AppError(404, 'Not found') : new AppError(403, 'Forbidden'));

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
  eventId: z.string().optional(),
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
  const filter = manageableFilter(actor, id);
  const { password: pw } = z.object({ password }).parse(input);
  await hit(`reset:${actor.id}`, 10, 3600);
  const u = await User.findOneAndUpdate(filter, { $set: { passwordHash: await bcrypt.hash(pw, BCRYPT_COST) }, $inc: { sessionVersion: 1 } });
  if (!u) throw noAccount(actor);
  return { ok: true };
}

export async function updateAdmin(actor: Actor, id: string, patch: unknown) {
  const filter = manageableFilter(actor, id);
  const data = updateAdminInput.parse(patch);
  return withTx(async (s) => {
    const before = await User.findOne(filter).session(s).lean();
    if (!before) throw noAccount(actor);
    // Admins move between branches, volunteers between events (which also sets their branch).
    if (data.eventId && before.role !== 'volunteer') throw new AppError(400, 'Only volunteers are assigned to events');
    if (data.branchId && before.role !== 'branch_admin') throw new AppError(400, 'Move a volunteer by choosing another event');
    if (data.branchId) await guardBranch(data.branchId, s);
    if (data.eventId) data.branchId = String((await volunteerEvent(actor, data.eventId, s)).branchId);
    // Deactivation or reassignment must end every existing session.
    const revoke = (data.active === false && before.active) || (data.branchId && data.branchId !== String(before.branchId)) || (data.eventId && data.eventId !== String(before.eventId));
    return (await User.findOneAndUpdate(filter, { $set: data, ...(revoke && { $inc: { sessionVersion: 1 } }) }, { returnDocument: 'after', session: s }).lean())!;
  });
}

// ---- Volunteers: event-scoped accounts. Super Admin (any event) or Branch Admin (own branch's events). ----

const createVolunteerInput = createAdminInput.omit({ branchId: true }).extend({ eventId: z.string() });

/** The event a volunteer may be assigned to by this actor (404 if gone, 403 if another branch's). */
async function volunteerEvent(actor: Actor, eventId: string, s: import('mongoose').ClientSession) {
  if (!isValidObjectId(eventId)) throw new AppError(404, 'Event not found');
  const ev = await Event.findOne({ _id: eventId, deletionState: 'active' }).session(s).lean();
  if (!ev) throw new AppError(404, 'Event not found');
  if (actor.role !== 'super_admin' && String(ev.branchId) !== actor.branchId) throw new AppError(403, 'Forbidden');
  await guardEvent(String(ev.branchId), eventId, s);
  return ev;
}

export async function createVolunteer(actor: Actor, input: unknown) {
  if (actor.role !== 'super_admin' && actor.role !== 'branch_admin') throw new AppError(403, 'Forbidden');
  const { password: pw, ...data } = createVolunteerInput.parse(input);
  const passwordHash = await bcrypt.hash(pw, BCRYPT_COST);
  const user = await withTx(async (s) => {
    const ev = await volunteerEvent(actor, data.eventId, s);
    const [u] = await User.create([{ ...data, branchId: ev.branchId, role: 'volunteer', passwordHash }], { session: s }).catch((e) => {
      if (e?.code === 11000) throw new AppError(409, 'An account with that email already exists');
      throw e;
    });
    return u;
  });
  return { user: (await User.findById(user._id).lean())! };
}

export async function listVolunteers(actor: Actor) {
  if (actor.role !== 'super_admin' && actor.role !== 'branch_admin') throw new AppError(403, 'Forbidden');
  await connectDb();
  return User.find({ role: 'volunteer', ...(actor.role === 'branch_admin' && { branchId: actor.branchId }) }).sort({ name: 1 }).lean();
}

const LOG_PAGE = 50;
export const LOG_KEEP_DAYS = 15;
const oldLogs = () => ({ createdAt: { $lt: new Date(Date.now() - LOG_KEEP_DAYS * 86400000) } });

/** The logs this admin may see: Super Admin all, Branch Admin only their branch. */
async function logScope(actor: Actor) {
  if (actor.role !== 'super_admin' && actor.role !== 'branch_admin') throw new AppError(403, 'Forbidden');
  await connectDb();
  return actor.role === 'branch_admin' ? { branchId: actor.branchId } : {};
}

/** Volunteer change log, newest first, with how many entries are old enough to delete. */
export async function listVolunteerLogs(actor: Actor, opts: { page?: number } = {}) {
  const q = await logScope(actor);
  const page = Math.max(1, Math.floor(Number(opts.page) || 1));
  const [items, total, deletable] = await Promise.all([
    VolunteerLog.find(q).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * LOG_PAGE).limit(LOG_PAGE).lean(),
    VolunteerLog.countDocuments(q),
    VolunteerLog.countDocuments({ ...q, ...oldLogs() }),
  ]);
  return { items, total, deletable, page, pageSize: LOG_PAGE };
}

/** Deletes only entries at least LOG_KEEP_DAYS old; newer ones can't be removed by anyone. */
export async function deleteOldVolunteerLogs(actor: Actor) {
  const q = await logScope(actor);
  const { deletedCount } = await VolunteerLog.deleteMany({ ...q, ...oldLogs() });
  return { deleted: deletedCount };
}
