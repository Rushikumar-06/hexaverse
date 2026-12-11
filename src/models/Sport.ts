import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    branchId: { type: ObjectId, ref: 'Branch', required: true },
    eventId: { type: ObjectId, ref: 'Event', required: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true },
    imageMediaId: { type: ObjectId, ref: 'Media', default: null },
    description: { type: String, default: '' },
    sportType: { type: String, enum: ['outdoor', 'indoor'], default: 'outdoor' },
    participation: { type: String, enum: ['solo', 'team'], default: 'team' },
    categories: { type: String, enum: ['mens', 'womens', 'both'], default: null }, // null = no category
    autoFixtures: { type: Boolean, default: false },
    fixturesDate: { type: String, default: null }, // YYYY-MM-DD; null = event start date
  },
  { timestamps: true },
);
schema.index({ eventId: 1, slug: 1 }, { unique: true });

export type SportDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const Sport = (mongoose.models.Sport as mongoose.Model<SportDoc>) ?? mongoose.model<SportDoc>('Sport', schema);
