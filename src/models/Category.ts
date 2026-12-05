import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    branchId: { type: ObjectId, ref: 'Branch', required: true },
    eventId: { type: ObjectId, ref: 'Event', required: true },
    sportId: { type: ObjectId, ref: 'Sport', required: true },
    name: { type: String, required: true, trim: true },
  },
  { timestamps: true },
);
schema.index({ eventId: 1, sportId: 1, name: 1 }, { unique: true });

export type CategoryDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const Category = (mongoose.models.Category as mongoose.Model<CategoryDoc>) ?? mongoose.model<CategoryDoc>('Category', schema);
