import mongoose, { Schema, type HydratedDocument, type Model, type Types } from "mongoose";

export interface BlockedIpFields {
  ip: string;
  owner: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type BlockedIpDocument = HydratedDocument<BlockedIpFields>;

const blockedIpSchema = new Schema<BlockedIpFields>({
  ip: { type: String, required: true, trim: true },
  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

blockedIpSchema.index({ owner: 1, ip: 1 }, { unique: true });
blockedIpSchema.index({ ip: 1 });

blockedIpSchema.pre("save", function (this: BlockedIpDocument) {
  this.updatedAt = new Date();
});

const BlockedIp =
  (mongoose.models.BlockedIp as Model<BlockedIpFields> | undefined) ||
  mongoose.model<BlockedIpFields>("BlockedIp", blockedIpSchema);

export default BlockedIp;
