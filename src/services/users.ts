import 'server-only';
import bcrypt from 'bcryptjs';
import { User } from '@/models';
import { connectDb } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { hit, resetLimit } from '@/lib/ratelimit';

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
