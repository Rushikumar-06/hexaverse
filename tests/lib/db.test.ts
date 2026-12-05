import { afterAll, beforeAll, expect, test } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { connectDb } from '@/lib/db';

let rs: MongoMemoryReplSet;
beforeAll(async () => {
  rs = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGODB_URI = rs.getUri();
});
afterAll(async () => {
  await mongoose.disconnect();
  await rs.stop();
});

test('concurrent connectDb calls share one connection', async () => {
  const [a, b, c] = await Promise.all([connectDb(), connectDb(), connectDb()]);
  expect(a).toBe(b);
  expect(b).toBe(c);
  expect(mongoose.connections.length).toBe(1);
  expect(mongoose.connection.readyState).toBe(1);
});
