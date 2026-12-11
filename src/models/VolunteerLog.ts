import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId, Mixed } = Schema.Types;

/** Append-only record of every change a volunteer makes. Written in the same transaction as the change. */
const schema = new Schema(
  {
    userId: { type: ObjectId, required: true }, // historical actor; survives user deletion
    userName: { type: String, required: true },
    branchId: { type: ObjectId, ref: 'Branch', required: true },
    eventId: { type: ObjectId, ref: 'Event', required: true },
    action: { type: String, enum: ['match.update', 'points.post'], required: true },
    targetId: { type: ObjectId, required: true }, // match id or point transaction id
    before: { type: Mixed, default: null },
    after: { type: Mixed, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
schema.index({ eventId: 1 }); // event deletion purges in batches by event
schema.index({ branchId: 1, createdAt: -1 });
schema.index({ createdAt: -1 });

export type VolunteerLogDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const VolunteerLog = (mongoose.models.VolunteerLog as mongoose.Model<VolunteerLogDoc>) ?? mongoose.model<VolunteerLogDoc>('VolunteerLog', schema);
