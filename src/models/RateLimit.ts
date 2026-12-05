import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
});
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type RateLimitDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const RateLimit = (mongoose.models.RateLimit as mongoose.Model<RateLimitDoc>) ?? mongoose.model<RateLimitDoc>('RateLimit', schema);
