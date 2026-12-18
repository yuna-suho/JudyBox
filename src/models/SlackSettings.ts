import mongoose, { Schema, type Model } from "mongoose";

export interface SlackSettingsFields {
  token: string;
  channelId: string;
  enabled: boolean;
  updatedAt: Date;
}

const slackSettingsSchema = new Schema<SlackSettingsFields>({
  token: { type: String, default: "" },
  channelId: { type: String, default: "" },
  enabled: { type: Boolean, default: false },
  updatedAt: { type: Date, default: Date.now },
});

const cached = mongoose.models.SlackSettings as
  | Model<SlackSettingsFields>
  | undefined;
if (cached && !cached.schema.path("enabled")) {
  cached.schema.add({ enabled: { type: Boolean, default: false } });
}

const SlackSettings =
  cached ||
  mongoose.model<SlackSettingsFields>("SlackSettings", slackSettingsSchema);

export default SlackSettings;
