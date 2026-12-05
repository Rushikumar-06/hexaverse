// Archives one exported Vercel log file, redacted, as a private Cloudinary raw asset (kept 30 days). Usage:
//   npx tsx --conditions=react-server --env-file=.env scripts/export-logs.mts <log-file>
import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';
import { connectDb } from '@/lib/db';
import { uploadRawBuffer } from '@/lib/cloudinary';
import { redact } from '@/lib/redact';
import { LogArchive } from '@/models';

const RETENTION_DAYS = 30;
const [file] = process.argv.slice(2);
if (!file) throw new Error('usage: export-logs <log-file>');

const body = Buffer.from(redact(await readFile(file, 'utf8')));
await connectDb();
const { publicId } = await uploadRawBuffer(body);
await LogArchive.create({ cloudinaryPublicId: publicId, deliveryType: 'authenticated', byteSize: body.length, expiresAt: new Date(Date.now() + RETENTION_DAYS * 86400000) });
console.error(`Archived ${body.length} bytes as ${publicId} (expires in ${RETENTION_DAYS} days).`);
await mongoose.disconnect();
