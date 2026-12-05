import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    branchId: { type: ObjectId, ref: 'Branch', required: true },
    eventId: { type: ObjectId, ref: 'Event', required: true },
    sportId: { type: ObjectId, ref: 'Sport', required: true },
    categoryId: { type: ObjectId, ref: 'Category', default: null },
    roundId: { type: ObjectId, ref: 'Round', default: null },
    revision: { type: Number, default: 0 },
    house1Id: { type: ObjectId, ref: 'House', required: true },
    house2Id: { type: ObjectId, ref: 'House', required: true },
    scheduledAt: { type: Date, required: true },
    playingArea: { type: String, default: '' },
    house1Score: { type: Number, default: null },
    house2Score: { type: Number, default: null },
    winnerHouseId: { type: ObjectId, ref: 'House', default: null },
    status: { type: String, enum: ['upcoming', 'ongoing', 'completed', 'postponed', 'cancelled'], default: 'upcoming' },
  },
  { timestamps: true },
);
schema.index({ eventId: 1, scheduledAt: 1 });
schema.index({ eventId: 1, sportId: 1, status: 1 });

export type MatchDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const Match = (mongoose.models.Match as mongoose.Model<MatchDoc>) ?? mongoose.model<MatchDoc>('Match', schema);
