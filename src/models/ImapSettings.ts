import mongoose, { Schema, type Types } from "mongoose";

export interface ImapSettingsFields {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  enabled: boolean;
  owner?: Types.ObjectId;
  sender?: Types.ObjectId;
  updatedAt: Date;
}

const imapSettingsSchema = new Schema<ImapSettingsFields>({
  host: { type: String, default: "" },
  port: { type: Number, default: 993 },
  secure: { type: Boolean, default: true },
  username: { type: String, default: "" },
  password: { type: String, default: "" },
  enabled: { type: Boolean, default: false },
  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
    index: true,
  },
  sender: {
    type: Schema.Types.ObjectId,
    ref: "SmtpSettings",
    index: true,
    unique: true,
    sparse: true,
  },
  updatedAt: { type: Date, default: Date.now },
});

if (mongoose.models.ImapSettings) {
  mongoose.deleteModel("ImapSettings");
}
const ImapSettings = mongoose.model<ImapSettingsFields>(
  "ImapSettings",
  imapSettingsSchema,
);

export default ImapSettings;
