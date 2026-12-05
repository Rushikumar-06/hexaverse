import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const { ObjectId } = Schema.Types;

const schema = new Schema(
  {
    branchId: { type: ObjectId, ref: 'Branch', required: true },
    eventId: { type: ObjectId, ref: 'Event', default: null },
    cloudinaryPublicId: { type: String, required: true },
    resourceType: { type: String, required: true },
    deliveryType: { type: String, required: true },
    contentType: { type: String, required: true },
    byteSize: { type: Number, required: true },
    originalName: { type: String, default: '' },
    pendingDeletion: { type: Boolean, default: false },
  },
  { timestamps: true },
);
schema.index({ branchId: 1, eventId: 1 });

export type MediaDoc = InferSchemaType<typeof schema> & { _id: mongoose.Types.ObjectId };
export const Media = (mongoose.models.Media as mongoose.Model<MediaDoc>) ?? mongoose.model<MediaDoc>('Media', schema);
