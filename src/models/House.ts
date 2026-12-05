import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    branchId: { type: ObjectId, ref: 'Branch', required: true },
    eventId: { type: ObjectId, ref: 'Event', required: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true },
    logoMediaId: { type: ObjectId, ref: 'Media', default: null },
    colour: { type: String, required: true },
    description: { type: String, default: '' },
    totalPoints: { type: Number, default: 0 },
    pointsReachedAt: { type: Date, default: null },
    pointsReachedOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);
schema.index({ eventId: 1, slug: 1 }, { unique: true });
schema.index({ eventId: 1, totalPoints: -1, pointsReachedOrder: 1, _id: 1 });

export type HouseDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const House = (mongoose.models.House as mongoose.Model<HouseDoc>) ?? mongoose.model<HouseDoc>('House', schema);
