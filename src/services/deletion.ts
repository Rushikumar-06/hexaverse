import 'server-only';
import type { Model, Types } from 'mongoose';
import { Branch, Event, House, Match, Media, PointTransaction, Sport, User, VolunteerLog } from '@/models';
import { connectDb } from '@/lib/db';
import { destroyAsset } from '@/lib/cloudinary';
import { assertBranch, assertSuperAdmin, guardBranch, guardEvent, withTx, type Actor } from './guard';

const BATCH = 500;
const EVENT_CHILDREN = [Match, PointTransaction, VolunteerLog, Sport, House] as unknown as Model<{ _id: unknown }>[];

/** Deletes `filter`'s docs in retryable batches (bounded per round trip). */
async function deleteInBatches(model: Model<{ _id: unknown }>, filter: Record<string, unknown>) {
  for (;;) {
    const ids = (await model.find(filter).select('_id').limit(BATCH).lean()).map((d) => d._id);
    if (!ids.length) return;
    await model.deleteMany({ ...filter, _id: { $in: ids } });
  }
}

/** Cloudinary first, row second; failures stay pendingDeletion for resumeDeletions. Returns true if none are left. */
async function purgeMedia(filter: Record<string, unknown>): Promise<boolean> {
  await Media.updateMany(filter, { $set: { pendingDeletion: true } });
  let left = false;
  for (;;) {
    const batch = await Media.find({ ...filter, pendingDeletion: true }).limit(BATCH).lean();
    let progressed = false;
    for (const m of batch) {
      try {
        await destroyAsset(m.cloudinaryPublicId);
        await Media.deleteOne({ _id: m._id });
        progressed = true;
      } catch (e) {
        console.error('media cleanup failed; will retry', String(m._id), e);
        left = true;
      }
    }
    if (!batch.length || !progressed) return !left && !batch.length;
  }
}

async function purgeEvent(eventId: Types.ObjectId | string): Promise<boolean> {
  for (const model of EVENT_CHILDREN) await deleteInBatches(model, { eventId });
  if (!(await purgeMedia({ eventId }))) return false;
  await deleteInBatches(User as unknown as Model<{ _id: unknown }>, { eventId, role: 'volunteer' });
  await Event.deleteOne({ _id: eventId, deletionState: 'deleting' });
  return true;
}

async function purgeBranch(branchId: Types.ObjectId | string): Promise<boolean> {
  let done = true;
  for (const ev of await Event.find({ branchId }).select('_id').lean()) done = (await purgeEvent(ev._id)) && done;
  await deleteInBatches(User as unknown as Model<{ _id: unknown }>, { branchId, role: { $in: ['branch_admin', 'volunteer'] } });
  done = (await purgeMedia({ branchId, eventId: null })) && done;
  if (done) await Branch.deleteOne({ _id: branchId, deletionState: 'deleting' });
  return done;
}

/** Hides the event at once (same tx as the write guard), then removes its data. Returns false if media cleanup must be retried. */
export async function deleteEvent(actor: Actor, branchId: string, eventId: string): Promise<{ complete: boolean }> {
  assertBranch(actor, branchId);
  await withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await Event.updateOne({ _id: eventId }, { $set: { deletionState: 'deleting' } }, { session: s });
    await User.updateMany({ eventId, role: 'volunteer' }, { $set: { active: false }, $inc: { sessionVersion: 1 } }, { session: s });
  });
  return { complete: await purgeEvent(eventId) };
}

/** Hides the branch and all its events, locks out its admins, then removes everything. */
export async function deleteBranch(actor: Actor, branchId: string): Promise<{ complete: boolean }> {
  assertSuperAdmin(actor);
  await withTx(async (s) => {
    await guardBranch(branchId, s);
    await Branch.updateOne({ _id: branchId }, { $set: { deletionState: 'deleting' } }, { session: s });
    await Event.updateMany({ branchId }, { $set: { deletionState: 'deleting' }, $inc: { guardVersion: 1 } }, { session: s });
    await User.updateMany({ branchId, role: { $in: ['branch_admin', 'volunteer'] } }, { $set: { active: false }, $inc: { sessionVersion: 1 } }, { session: s });
  });
  return { complete: await purgeBranch(branchId) };
}

/** Branches + events whose deletion stopped part-way (media cleanup failed); shown on the Super Admin dashboard. */
export async function countPendingDeletions(actor: Actor): Promise<number> {
  assertSuperAdmin(actor);
  await connectDb();
  // Events of a deleting branch count once, as their branch. Includes deletions still running (seconds).
  const deletingBranches = await Branch.find({ deletionState: 'deleting' }).distinct('_id');
  const events = await Event.countDocuments({ deletionState: 'deleting', branchId: { $nin: deletingBranches } });
  return deletingBranches.length + events;
}

/** Operator entry (scripts/resume-deletions.mts): finishes deletions that stopped part-way. */
export async function resumeDeletions(): Promise<{ pending: number }> {
  await connectDb();
  let pending = 0;
  for (const b of await Branch.find({ deletionState: 'deleting' }).select('_id').lean()) if (!(await purgeBranch(b._id))) pending++;
  for (const e of await Event.find({ deletionState: 'deleting' }).select('_id').lean()) if (!(await purgeEvent(e._id))) pending++;
  return { pending };
}
