import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    branchId: { type: ObjectId, ref: 'Branch', required: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true },
    description: { type: String, default: '' },
    bannerMediaId: { type: ObjectId, ref: 'Media', default: null },
    rules: { type: String, default: '' },
    guidelines: { type: String, default: '' },
    startDate: { type: String, required: true }, // YYYY-MM-DD, Asia/Kolkata calendar date
    endDate: { type: String, required: true },
    publicationState: { type: String, enum: ['draft', 'published'], default: 'draft' },
    lifecycleStatus: { type: String, enum: ['upcoming', 'ongoing', 'completed'], default: 'upcoming' },
    firstPublishedAt: { type: Date, default: null },
    pointsSequence: { type: Number, default: 0 },
    deletionState: { type: String, enum: ['active', 'deleting'], default: 'active' },
    guardVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);
schema.index({ branchId: 1, slug: 1 }, { unique: true });
schema.index({ branchId: 1, publicationState: 1, startDate: 1 });

export type EventDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const Event = (mongoose.models.Event as mongoose.Model<EventDoc>) ?? mongoose.model<EventDoc>('Event', schema);
