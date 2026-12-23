import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface SmtpSettingsFields {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  enabled: boolean;
  owner?: Types.ObjectId;
  updatedAt: Date;
}

const smtpSettingsSchema = new Schema<SmtpSettingsFields>({
  host: { type: String, default: "" },
  port: { type: Number, default: 465 },
  secure: { type: Boolean, default: false },
  username: { type: String, default: "" },
  password: { type: String, default: "" },
  fromName: { type: String, default: "" },
  fromEmail: { type: String, default: "" },
  enabled: { type: Boolean, default: false },
  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
    index: true,
  },
  updatedAt: { type: Date, default: Date.now },
});

if (mongoose.models.SmtpSettings) {
  mongoose.deleteModel("SmtpSettings");
}
const SmtpSettings = mongoose.model<SmtpSettingsFields>(
  "SmtpSettings",
  smtpSettingsSchema,
);

export default SmtpSettings;
