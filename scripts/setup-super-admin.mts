// One-time Super Admin provisioning. Usage:
//   npx tsx --conditions=react-server --env-file=.env scripts/setup-super-admin.mts <email> "<name>"
// The password is read from stdin (never argv). Hide it while typing: `read -rs PW; echo "$PW" | npx tsx ...`
import { createInterface } from 'node:readline/promises';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDb } from '@/lib/db';
import { User } from '@/models';
import { BCRYPT_COST } from '@/services/users';

const [email, name] = process.argv.slice(2);
if (!email || !name) throw new Error('usage: setup-super-admin <email> <name>');

await connectDb();
if (await User.exists({ role: 'super_admin' })) {
  console.error('A super admin already exists. Refusing.');
  process.exit(1);
}
const rl = createInterface({ input: process.stdin, output: process.stderr, terminal: false });
const password = await rl.question('Password (6+ chars): '); // readline already drops the newline; keep spaces
rl.close();
if (password.length < 6) throw new Error('Password must be at least 6 characters');
await User.create({ name, email, role: 'super_admin', passwordHash: await bcrypt.hash(password, BCRYPT_COST) });
console.error(`Super admin ${email} created.`);
await mongoose.disconnect();
