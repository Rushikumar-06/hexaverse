import 'server-only';
import mongoose, { isValidObjectId, type ClientSession } from 'mongoose';
import { Branch, Event, User } from '@/models';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';

export type Actor = { id: string; name: string; role: 'super_admin' | 'branch_admin'; branchId: string | null };
type GetSession = () => Promise<{ uid?: string; sv?: number } | null>;

// Lazy so unit tests can inject a session without loading Auth.js.
const authSession: GetSession = async () => (await import('@/auth')).auth();

const unauthenticated = () => new AppError(401, 'Unauthenticated');

/** The security boundary: re-reads the user on every request (active, role, branch, sessionVersion). */
export async function requireActor(opts: { allowMustChange?: boolean } = {}, getSession: GetSession = authSession): Promise<Actor> {
  const s = await getSession();
  if (!s?.uid || !isValidObjectId(s.uid)) throw unauthenticated();
  await connectDb();
  const u = await User.findById(s.uid).lean();
  if (!u || !u.active || u.sessionVersion !== s.sv) throw unauthenticated();
  if (u.role === 'branch_admin') {
    const branchOk = u.branchId && (await Branch.exists({ _id: u.branchId, deletionState: 'active' }));
    if (!branchOk) throw unauthenticated();
  }
  if (u.mustChangePassword && !opts.allowMustChange) throw new AppError(403, 'Password change required');
  return { id: String(u._id), name: u.name, role: u.role, branchId: u.branchId ? String(u.branchId) : null };
}

export async function requireSuperAdmin(getSession?: GetSession): Promise<Actor> {
  const a = await requireActor({}, getSession);
  if (a.role !== 'super_admin') throw new AppError(403, 'Forbidden');
  return a;
}

export function assertBranch(actor: Actor, branchId: string): void {
  if (actor.role !== 'super_admin' && actor.branchId !== branchId) throw new AppError(403, 'Forbidden');
}

const notFound = () => new AppError(404, 'Not found');

// ponytail: serializes all writes per event; fine at college write volume
export async function guardEvent(branchId: string, eventId: string, session: ClientSession) {
  if (!isValidObjectId(branchId) || !isValidObjectId(eventId)) throw notFound();
  const ev = await Event.findOneAndUpdate(
    { _id: eventId, branchId, deletionState: 'active' },
    { $inc: { guardVersion: 1 } },
    { session, new: true },
  );
  if (!ev) throw notFound();
  return ev;
}

export async function guardBranch(branchId: string, session: ClientSession) {
  if (!isValidObjectId(branchId)) throw notFound();
  const b = await Branch.findOneAndUpdate({ _id: branchId, deletionState: 'active' }, { $inc: { guardVersion: 1 } }, { session, new: true });
  if (!b) throw notFound();
  return b;
}

export async function withTx<T>(fn: (s: ClientSession) => Promise<T>): Promise<T> {
  await connectDb();
  return mongoose.connection.transaction(fn);
}

/** requireActor for pages: 401 → login, password-change 403 → change-password. */
export async function pageActor(opts: { allowMustChange?: boolean } = {}): Promise<Actor> {
  const { redirect } = await import('next/navigation');
  try {
    return await requireActor(opts);
  } catch (e) {
    if (e instanceof AppError && e.status === 401) redirect('/admin/login');
    if (e instanceof AppError && e.status === 403) redirect('/admin/change-password');
    throw e;
  }
}

export function assertSuperAdmin(actor: Actor): void {
  if (actor.role !== 'super_admin') throw new AppError(403, 'Forbidden');
}
