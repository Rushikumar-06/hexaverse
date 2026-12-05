import 'server-only';
import { RateLimit } from '@/models';
import { AppError } from './errors';
import { connectDb } from './db';

/** Fixed-window counter shared across instances (Mongo TTL cleans up). Throws 429 past `limit`. */
export async function hit(key: string, limit: number, windowSec: number): Promise<void> {
  await connectDb();
  const now = new Date();
  const live = { $gt: ['$expiresAt', now] };
  const update = [{ $set: {
    count: { $cond: [live, { $add: ['$count', 1] }, 1] },
    expiresAt: { $cond: [live, '$expiresAt', new Date(now.getTime() + windowSec * 1000)] },
  } }];
  const run = () => RateLimit.findOneAndUpdate({ key }, update, { upsert: true, returnDocument: 'after', updatePipeline: true }).lean();
  // Two first-hits can race on the unique key; the loser retries as an update.
  const doc = await run().catch((e) => (e?.code === 11000 ? run() : Promise.reject(e)));
  if (doc!.count > limit) throw new AppError(429, 'Too many attempts. Try again later.');
}

export const resetLimit = (key: string) => RateLimit.deleteOne({ key });
