import { afterAll, beforeAll, expect, test } from 'vitest';
import mongoose from 'mongoose';
import { startTestDb, stopTestDb } from './helpers/db';

const Smoke = mongoose.models.Smoke ?? mongoose.model('Smoke', new mongoose.Schema({ n: Number }));

beforeAll(startTestDb);
afterAll(stopTestDb);

test('multi-document transaction commits', async () => {
  await mongoose.connection.transaction(async (s) => {
    await Smoke.create([{ n: 1 }], { session: s });
  });
  expect(await Smoke.countDocuments()).toBe(1);
});
