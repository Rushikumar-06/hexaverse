import bcrypt from 'bcryptjs';
import { MongoClient } from 'mongodb';
import { E2E_DB } from '../playwright.config';

export const SUPER = { email: 'root@e2e.test', password: 'super-admin-e2e-pass' };

// Fresh DB per run, seeded with one Super Admin (what scripts/setup-super-admin does in production).
export default async function globalSetup() {
  const c = await MongoClient.connect(E2E_DB);
  const db = c.db();
  await db.dropDatabase();
  await db.collection('users').insertOne({
    name: 'Root Admin', email: SUPER.email, role: 'super_admin', branchId: null, active: true, sessionVersion: 0,
    passwordHash: await bcrypt.hash(SUPER.password, 4), createdAt: new Date(), updatedAt: new Date(),
  });
  await c.close();
}
