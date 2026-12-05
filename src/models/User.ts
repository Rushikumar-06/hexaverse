import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['super_admin', 'branch_admin'], required: true },
    branchId: { type: ObjectId, ref: 'Branch', default: null },
    active: { type: Boolean, default: true },
    sessionVersion: { type: Number, default: 0 },
    mustChangePassword: { type: Boolean, default: false },
    temporaryPasswordExpiresAt: { type: Date, default: null },
    temporaryPasswordConsumedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
schema.index({ branchId: 1 });

export type UserDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const User = (mongoose.models.User as mongoose.Model<UserDoc>) ?? mongoose.model<UserDoc>('User', schema);
