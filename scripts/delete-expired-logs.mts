// Deletes log archives past their expiry from Cloudinary, then their records. Safe to re-run. Usage:
//   npx tsx --conditions=react-server --env-file=.env scripts/delete-expired-logs.mts
import mongoose from 'mongoose';
import { connectDb } from '@/lib/db';
import { destroyAsset } from '@/lib/cloudinary';
import { LogArchive } from '@/models';

await connectDb();
let failed = 0;
for (const a of await LogArchive.find({ expiresAt: { $lte: new Date() } }).lean()) {
  try {
    await destroyAsset(a.cloudinaryPublicId, 'raw');
    await LogArchive.deleteOne({ _id: a._id });
    console.error(`Deleted ${a.cloudinaryPublicId}`);
  } catch (e) {
    failed++;
    console.error(`Could not delete ${a.cloudinaryPublicId}; will retry next run.`, e);
  }
}
await mongoose.disconnect();
process.exit(failed ? 1 : 0);
