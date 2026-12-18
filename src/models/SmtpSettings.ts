import mongoose, { Schema, type Model } from "mongoose";

export interface SmtpSettingsFields {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
  enabled: boolean;
  updatedAt: Date;
}

const smtpSettingsSchema = new Schema<SmtpSettingsFields>({
  host: { type: String, default: "" },
  port: { type: Number, default: 587 },
  secure: { type: Boolean, default: false },
  username: { type: String, default: "" },
  password: { type: String, default: "" },
  fromName: { type: String, default: "" },
  fromEmail: { type: String, default: "" },
  enabled: { type: Boolean, default: false },
  updatedAt: { type: Date, default: Date.now },
});

const SmtpSettings =
  (mongoose.models.SmtpSettings as Model<SmtpSettingsFields> | undefined) ||
  mongoose.model<SmtpSettingsFields>("SmtpSettings", smtpSettingsSchema);

export default SmtpSettings;
