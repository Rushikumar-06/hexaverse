import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { ROUND_KEYS } from '@/lib/utils';

const { ObjectId } = Schema.Types;
// A bracket side filled from another match's result.
const source = new Schema({ matchId: { type: ObjectId, required: true }, take: { type: String, enum: ['winner', 'loser'], required: true } }, { _id: false });

const schema = new Schema(
  {
    branchId: { type: ObjectId, ref: 'Branch', required: true },
    eventId: { type: ObjectId, ref: 'Event', required: true },
    sportId: { type: ObjectId, ref: 'Sport', required: true },
    category: { type: String, enum: ['mens', 'womens'], default: null },
    round: { type: String, enum: ROUND_KEYS, default: null },
    revision: { type: Number, default: 0 },
    house1Id: { type: ObjectId, ref: 'House', default: null }, // null = to be decided
    house2Id: { type: ObjectId, ref: 'House', default: null },
    scheduledAt: { type: Date, required: true },
    winnerHouseId: { type: ObjectId, ref: 'House', default: null },
    status: { type: String, enum: ['upcoming', 'ongoing', 'completed', 'postponed', 'cancelled'], default: 'upcoming' },
    // Auto-fixture bracket only (slot null = manual match).
    slot: { type: String, default: null },
    src1: { type: source, default: null },
    src2: { type: source, default: null },
    awarded: { type: [new Schema({ houseId: ObjectId, amount: Number }, { _id: false })], default: undefined }, // final points posted
  },
  { timestamps: true },
);
schema.index({ eventId: 1, scheduledAt: 1 });
schema.index({ eventId: 1, sportId: 1, status: 1 });
schema.index({ eventId: 1, status: 1, scheduledAt: 1 }); // public today view

export type MatchDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const Match = (mongoose.models.Match as mongoose.Model<MatchDoc>) ?? mongoose.model<MatchDoc>('Match', schema);
