// Adds demo branches (each with a live, a draft and a past event) plus one branch admin per branch.
// Skips any branch whose slug already exists, so it is safe to re-run. Never deletes anything.
// Usage: npx tsx --env-file=.env.local scripts/seed-demo.mts
import bcrypt from 'bcryptjs';
import { MongoClient } from 'mongodb';
import { seedPublic } from '../e2e/seed';

const PASSWORD = 'demo123';
const BRANCHES = [
  { slug: 'bengaluru', name: 'Bengaluru Campus', admin: { name: 'Kavya Reddy', email: 'blr@niat.in' } },
  { slug: 'chennai', name: 'Chennai Campus', admin: { name: 'Arjun Iyer', email: 'chn@niat.in' } },
  { slug: 'pune', name: 'Pune Campus', admin: { name: 'Meera Joshi', email: 'pune@niat.in' } },
];

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is not set');
const client = await MongoClient.connect(uri);
const db = client.db();
const hash = await bcrypt.hash(PASSWORD, 10);

for (const b of BRANCHES) {
  if (await db.collection('branches').findOne({ slug: b.slug })) { console.log(`skip ${b.slug} (exists)`); continue; }
  const s = await seedPublic(db, b.slug, b.name);
  await db.collection('branches').updateOne({ _id: s.branchId }, { $set: { description: `Home of the ${b.name} houses.` } });
  if (!(await db.collection('users').findOne({ email: b.admin.email }))) {
    const now = new Date();
    await db.collection('users').insertOne({
      ...b.admin, role: 'branch_admin', branchId: s.branchId, active: true, sessionVersion: 0, passwordHash: hash, createdAt: now, updatedAt: now,
    });
  }
  console.log(`added ${b.name}: /branches/${b.slug}, admin ${b.admin.email} / ${PASSWORD}`);
}
await client.close();
