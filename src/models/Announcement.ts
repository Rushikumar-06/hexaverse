import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    branchId: { type: ObjectId, ref: 'Branch', required: true },
    eventId: { type: ObjectId, ref: 'Event', required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    displayOrder: { type: Number, default: null },
  },
  { timestamps: true },
);
schema.index({ eventId: 1, createdAt: -1 });

export type AnnouncementDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const Announcement = (mongoose.models.Announcement as mongoose.Model<AnnouncementDoc>) ?? mongoose.model<AnnouncementDoc>('Announcement', schema);
