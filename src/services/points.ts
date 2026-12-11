import 'server-only';
import { isValidObjectId, type ClientSession } from 'mongoose';
import { z } from 'zod';
import { Event, House, PointTransaction } from '@/models';
import type { PointTransactionDoc } from '@/models/PointTransaction';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { getEventForAdmin } from './events';
import { assertBranch, guardEvent, logVolunteer, withTx, type Actor } from './guard';

const MAX = Number.MAX_SAFE_INTEGER;
const pointsInput = z.object({
  houseId: z.string().min(1),
  amount: z.number().int().refine((n) => n !== 0 && Number.isSafeInteger(n), 'Enter a whole number other than 0'),
  reason: z.string().trim().min(1, 'A reason is required').max(500),
  // Generated once per form open and reused on retry, so a resubmit never posts twice.
  requestId: z.string().min(8).max(100),
});

export type Receipt = { id: string; houseId: string; amount: number; reason: string; balanceAfter: number; requestId: string; createdAt: Date };
const receipt = (t: PointTransactionDoc): Receipt => ({
  id: String(t._id), houseId: String(t.houseId), amount: t.amount, reason: t.reason, balanceAfter: t.balanceAfter, requestId: t.requestId, createdAt: t.createdAt as Date,
});

type Entry = { branchId: string; houseId: string; amount: number; reason: string; requestId: string };

/** One ledger entry inside the caller's transaction (caller has already guarded the event). Bumps the event's points sequence. */
export async function applyPoints(s: ClientSession, eventId: string, actor: Actor, d: Entry): Promise<PointTransactionDoc> {
  const ev = (await Event.findOneAndUpdate({ _id: eventId }, { $inc: { pointsSequence: 1 } }, { returnDocument: 'after', session: s }))!;
  const now = new Date();
  // The bounds keep the total within 0..MAX_SAFE_INTEGER atomically.
  const house = await House.findOneAndUpdate(
    { _id: d.houseId, eventId, totalPoints: { $gte: -d.amount, $lte: MAX - d.amount } },
    { $inc: { totalPoints: d.amount }, $set: { pointsReachedOrder: ev.pointsSequence, pointsReachedAt: now } },
    { returnDocument: 'after', session: s },
  );
  if (!house) {
    if (!(await House.exists({ _id: d.houseId, eventId }).session(s))) throw new AppError(404, 'House not found');
    throw new AppError(400, d.amount < 0 ? 'Rejected: the house total cannot go negative' : 'Rejected: the total would be too large');
  }
  const [t] = await PointTransaction.create(
    [{ ...d, eventId, adminId: actor.id, adminName: actor.name, balanceAfter: house.totalPoints, pointsReachedOrder: ev.pointsSequence }],
    { session: s },
  );
  return t.toObject();
}

export async function postPoints(actor: Actor, branchId: string, eventId: string, input: unknown): Promise<Receipt> {
  assertBranch(actor, branchId, eventId);
  const d = pointsInput.parse(input);
  if (!isValidObjectId(eventId) || !isValidObjectId(d.houseId)) throw new AppError(404, 'Not found');
  const attempt = () =>
    withTx(async (s) => {
      // Scope first: a replay must not answer for an event that is out of scope or being deleted.
      await guardEvent(branchId, eventId, s);
      const existing = await PointTransaction.findOne({ eventId, requestId: d.requestId }).session(s).lean();
      if (existing) {
        const same = String(existing.adminId) === actor.id && String(existing.houseId) === d.houseId && existing.amount === d.amount && existing.reason === d.reason;
        if (!same) throw new AppError(409, 'This request was already used for a different points entry');
        return receipt(existing);
      }
      const t = await applyPoints(s, eventId, actor, { ...d, branchId });
      await logVolunteer(s, actor, { branchId, eventId, action: 'points.post', targetId: t._id, after: { houseId: d.houseId, amount: d.amount, reason: d.reason, balanceAfter: t.balanceAfter } });
      return receipt(t);
    });
  // Two identical submits racing past the lookup: the loser hits the unique index and replays.
  return attempt().catch((e) => ((e as { code?: number })?.code === 11000 ? attempt() : Promise.reject(e)));
}

const PAGE = 50;
export async function listPoints(actor: Actor, branchId: string, eventId: string, opts: { page?: number } = {}) {
  await getEventForAdmin(actor, branchId, eventId);
  const page = Math.max(1, Math.floor(Number(opts.page) || 1));
  const [items, total] = await Promise.all([
    PointTransaction.find({ eventId }).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PAGE).limit(PAGE).lean(),
    PointTransaction.countDocuments({ eventId }),
  ]);
  return { items, total, page, pageSize: PAGE };
}

/** Points descending; ties go to whoever reached that total first (§5.8). Distinct sequential ranks. */
export async function getLeaderboard(eventId: string) {
  if (!isValidObjectId(eventId)) return [];
  await connectDb();
  const houses = await House.find({ eventId })
    .sort({ totalPoints: -1, pointsReachedOrder: 1, _id: 1 })
    .select('name slug colour logoMediaId totalPoints')
    .lean();
  return houses.map((house, i) => ({ rank: i + 1, house }));
}
