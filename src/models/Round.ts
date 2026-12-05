import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    branchId: { type: ObjectId, ref: 'Branch', required: true },
    eventId: { type: ObjectId, ref: 'Event', required: true },
    sportId: { type: ObjectId, ref: 'Sport', required: true },
    categoryId: { type: ObjectId, ref: 'Category', default: null },
    name: { type: String, required: true, trim: true },
    displayOrder: { type: Number, default: null },
  },
  { timestamps: true },
);
schema.index({ eventId: 1, sportId: 1, categoryId: 1, name: 1 }, { unique: true });

export type RoundDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const Round = (mongoose.models.Round as mongoose.Model<RoundDoc>) ?? mongoose.model<RoundDoc>('Round', schema);
