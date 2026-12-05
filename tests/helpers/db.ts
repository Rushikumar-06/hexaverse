import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let rs: MongoMemoryReplSet | undefined;

export async function startTestDb(): Promise<void> {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  process.env.MONGODB_URI = rs.getUri();
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}

export async function stopTestDb(): Promise<void> {
  await mongoose.disconnect();
  await rs?.stop();
}

export async function clearTestDb(): Promise<void> {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}
