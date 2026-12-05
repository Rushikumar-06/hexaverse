import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    cloudinaryPublicId: { type: String, required: true },
    deliveryType: { type: String, required: true },
    periodStart: { type: Date, default: null },
    periodEnd: { type: Date, default: null },
    byteSize: { type: Number, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export type LogArchiveDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const LogArchive = (mongoose.models.LogArchive as mongoose.Model<LogArchiveDoc>) ?? mongoose.model<LogArchiveDoc>('LogArchive', schema);
