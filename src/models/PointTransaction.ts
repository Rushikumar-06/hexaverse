import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    branchId: { type: ObjectId, ref: 'Branch', required: true },
    eventId: { type: ObjectId, ref: 'Event', required: true },
    houseId: { type: ObjectId, ref: 'House', required: true },
    amount: { type: Number, required: true },
    reason: { type: String, required: true },
    adminId: { type: ObjectId, required: true }, // historical actor; survives user deletion
    adminName: { type: String, required: true },
    requestId: { type: String, required: true },
    balanceAfter: { type: Number, required: true },
    pointsReachedOrder: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
schema.index({ eventId: 1, houseId: 1, createdAt: -1 });
schema.index({ eventId: 1, requestId: 1 }, { unique: true });

export type PointTransactionDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const PointTransaction = (mongoose.models.PointTransaction as mongoose.Model<PointTransactionDoc>) ?? mongoose.model<PointTransactionDoc>('PointTransaction', schema);
