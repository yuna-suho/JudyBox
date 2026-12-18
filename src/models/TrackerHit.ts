import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface TrackerHitFields {
  tracker: Types.ObjectId;
  seenAt: Date;
  ip: string;
  userAgent: string;
  browser: string;
  os: string;
  device: string;
  language: string;
  referer: string;
}

const trackerHitSchema = new Schema<TrackerHitFields>({
  tracker: {
    type: Schema.Types.ObjectId,
    ref: "Tracker",
    required: true,
  },
  seenAt: {
    type: Date,
    required: true,
    default: Date.now,
  },
  ip: { type: String, default: "" },
  userAgent: { type: String, default: "" },
  browser: { type: String, default: "" },
  os: { type: String, default: "" },
  device: { type: String, default: "" },
  language: { type: String, default: "" },
  referer: { type: String, default: "" },
});

trackerHitSchema.index({ tracker: 1, seenAt: -1 });

const TrackerHit =
  (mongoose.models.TrackerHit as Model<TrackerHitFields> | undefined) ||
  mongoose.model<TrackerHitFields>("TrackerHit", trackerHitSchema);

export default TrackerHit;
