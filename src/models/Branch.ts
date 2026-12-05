import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: '' },
    logoMediaId: { type: ObjectId, ref: 'Media', default: null },
    deletionState: { type: String, enum: ['active', 'deleting'], default: 'active' },
    guardVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export type BranchDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const Branch = (mongoose.models.Branch as mongoose.Model<BranchDoc>) ?? mongoose.model<BranchDoc>('Branch', schema);
