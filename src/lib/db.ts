import 'server-only';
import mongoose from 'mongoose';
import { env } from './env';

const g = globalThis as typeof globalThis & { __mongoose?: Promise<typeof mongoose> };

export function connectDb(): Promise<typeof mongoose> {
  // ponytail: pool sizes are starting values, tune after k6 (Task 30)
  g.__mongoose ??= mongoose
    .connect(env().MONGODB_URI, { maxPoolSize: 10, minPoolSize: 0, serverSelectionTimeoutMS: 5000, waitQueueTimeoutMS: 5000 })
    .catch((e) => {
      g.__mongoose = undefined; // allow retry after a failed connect
      throw e;
    });
  return g.__mongoose;
}
