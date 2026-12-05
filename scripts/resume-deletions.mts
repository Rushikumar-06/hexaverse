// Finishes branch/event deletions that stopped part-way (e.g. Cloudinary was down). Safe to re-run. Usage:
//   npx tsx --conditions=react-server --env-file=.env scripts/resume-deletions.mts
import mongoose from 'mongoose';
import { resumeDeletions } from '@/services/deletion';

const { pending } = await resumeDeletions();
console.error(pending ? `${pending} deletion(s) still waiting on media cleanup; run again later.` : 'All deletions finished.');
await mongoose.disconnect();
process.exit(pending ? 1 : 0);
