import 'server-only';
import { cache } from 'react';
import mongoose, { isValidObjectId, Types, type ClientSession } from 'mongoose';
import { Branch, Event, Media, User, VolunteerLog } from '@/models';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';

export type Actor = { id: string; name: string; role: 'super_admin' | 'branch_admin' | 'volunteer'; branchId: string | null; eventId?: string | null };
type GetSession = () => Promise<{ uid?: string; sv?: number; at?: number } | null>;

export const SESSION_MAX_AGE_SEC = 12 * 60 * 60;

// Lazy so unit tests can inject a session without loading Auth.js.
const authSession: GetSession = async () => (await import('@/auth')).auth();

const unauthenticated = () => new AppError(401, 'Unauthenticated');

/** The security boundary: re-reads the user on every request (active, role, branch, sessionVersion). */
export async function requireActor(getSession: GetSession = authSession): Promise<Actor> {
  const s = await getSession();
  if (!s?.uid || !isValidObjectId(s.uid)) throw unauthenticated();
  // Absolute lifetime: a session older than 12h ends even if it was used all along.
  if (!s.at || Date.now() - s.at > SESSION_MAX_AGE_SEC * 1000) throw unauthenticated();
  await connectDb();
  const u = await User.findById(s.uid).lean();
  if (!u || !u.active || u.sessionVersion !== s.sv) throw unauthenticated();
  if (!(await scopeActive(u))) throw unauthenticated();
  return { id: String(u._id), name: u.name, role: u.role, branchId: u.branchId ? String(u.branchId) : null, eventId: u.eventId ? String(u.eventId) : null };
}

/** A Branch Admin needs a live branch; a Volunteer also needs a live event in that branch. */
export async function scopeActive(u: { role: string; branchId?: unknown; eventId?: unknown }): Promise<boolean> {
  if (u.role === 'super_admin') return true;
  if (!u.branchId || !(await Branch.exists({ _id: u.branchId, deletionState: 'active' }))) return false;
  if (u.role === 'volunteer') return !!u.eventId && !!(await Event.exists({ _id: u.eventId, branchId: u.branchId, deletionState: 'active' }));
  return true;
}

export async function requireSuperAdmin(getSession?: GetSession): Promise<Actor> {
  const a = await requireActor(getSession);
  if (a.role !== 'super_admin') throw new AppError(403, 'Forbidden');
  return a;
}

/** Pass eventId for event-level work; without it volunteers (event-scoped) are refused. */
export function assertBranch(actor: Actor, branchId: string, eventId?: string): void {
  if (actor.role === 'super_admin') return;
  if (actor.branchId !== branchId) throw new AppError(403, 'Forbidden');
  if (actor.role === 'volunteer' && (!eventId || eventId !== actor.eventId)) throw new AppError(403, 'Forbidden');
}

/** Volunteers may only update matches and post points; everything else is admin-only. */
export function denyVolunteer(actor: Actor): void {
  if (actor.role === 'volunteer') throw new AppError(403, 'Forbidden');
}

/** Records a volunteer's change inside the caller's transaction; a no-op for admins. */
export async function logVolunteer(
  s: ClientSession, actor: Actor, e: { branchId: string; eventId: string; action: 'match.update' | 'points.post'; targetId: Types.ObjectId; before?: unknown; after?: unknown },
): Promise<void> {
  if (actor.role !== 'volunteer') return;
  await VolunteerLog.create([{ ...e, userId: actor.id, userName: actor.name }], { session: s });
}

export const homeFor = (a: Actor) =>
  a.role === 'super_admin' ? '/super-admin/dashboard' : a.role === 'volunteer' ? `/admin/events/${a.eventId}/matches` : '/admin/dashboard';

const notFound = () => new AppError(404, 'Not found');

// ponytail: serializes all writes per event; fine at college write volume
export async function guardEvent(branchId: string, eventId: string, session: ClientSession, inc: { pointsSequence?: number } = {}) {
  if (!isValidObjectId(branchId) || !isValidObjectId(eventId)) throw notFound();
  const ev = await Event.findOneAndUpdate(
    { _id: eventId, branchId, deletionState: 'active' },
    { $inc: { guardVersion: 1, ...inc } },
    { session, returnDocument: 'after' },
  );
  if (!ev) throw notFound();
  return ev;
}

export async function guardBranch(branchId: string, session: ClientSession) {
  if (!isValidObjectId(branchId)) throw notFound();
  const b = await Branch.findOneAndUpdate({ _id: branchId, deletionState: 'active' }, { $inc: { guardVersion: 1 } }, { session, returnDocument: 'after' });
  if (!b) throw notFound();
  return b;
}

export async function withTx<T>(fn: (s: ClientSession) => Promise<T>): Promise<T> {
  await connectDb();
  return mongoose.connection.transaction(fn);
}

// One user read per server render, shared by the layout and the page.
const renderActor = cache(() => requireActor());

/**
 * requireActor for pages: 401 → login. With `role`, the other role is sent to its own home.
 * (Pages render in parallel with their layout, so each page checks for itself.)
 */
export async function pageActor(role?: Actor['role'] | Actor['role'][]): Promise<Actor> {
  const { redirect } = await import('next/navigation');
  let actor: Actor;
  try {
    actor = await renderActor();
  } catch (e) {
    if (e instanceof AppError && e.status === 401) redirect('/admin/login');
    throw e;
  }
  if (role && ![role].flat().includes(actor.role)) redirect(homeFor(actor));
  return actor;
}

export function assertSuperAdmin(actor: Actor): void {
  if (actor.role !== 'super_admin') throw new AppError(403, 'Forbidden');
}

type EventScoped = { findOne(filter: object): { session(s: ClientSession): PromiseLike<unknown> } };

/** Loads a document only if it belongs to this event (crafted cross-event ids → 404). */
export async function inEvent<T>(model: EventScoped, id: unknown, eventId: string, s: ClientSession, what: string): Promise<T> {
  const doc = isValidObjectId(id) ? await model.findOne({ _id: id, eventId }).session(s) : null;
  if (!doc) throw new AppError(404, `${what} not found`);
  return doc as T;
}

/** An image field may only point at media uploaded for this branch/event (eventId null = branch-level). */
export async function assertMedia(id: string, branchId: string, eventId: string | null, s: ClientSession): Promise<void> {
  const ok = isValidObjectId(id) && (await Media.exists({ _id: id, branchId, eventId, pendingDeletion: false }).session(s));
  if (!ok) throw new AppError(404, 'Image not found');
}
