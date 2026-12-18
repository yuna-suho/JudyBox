import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";
import type { StoredImage } from "@/types";

export interface TrackerFields {
  tag: string;
  image?: StoredImage;
  createdAt: Date;
  updatedAt: Date;
}

export type TrackerDocument = HydratedDocument<TrackerFields>;

const imageSchema = new Schema<StoredImage>(
  {
    storedName: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { _id: false },
);

const trackerSchema = new Schema<TrackerFields>({
  tag: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  image: imageSchema,
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

trackerSchema.pre("save", function (this: TrackerDocument) {
  this.updatedAt = new Date();
});

const Tracker =
  (mongoose.models.Tracker as Model<TrackerFields> | undefined) ||
  mongoose.model<TrackerFields>("Tracker", trackerSchema);

export default Tracker;
