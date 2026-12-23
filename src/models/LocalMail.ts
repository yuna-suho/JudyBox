import mongoose, { Schema, type Types } from "mongoose";

export type LocalMailFolder = "sent" | "drafts" | "trash";

export interface LocalMailAttachment {
  filename: string;
  contentType: string;
  content: Buffer;
  cid?: string;
  inline?: boolean;
}

export interface LocalMailFields {
  owner?: Types.ObjectId;
  smtpId: Types.ObjectId;
  folder: LocalMailFolder;
  fromName: string;
  fromEmail: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments: LocalMailAttachment[];
  createdAt: Date;
  updatedAt: Date;
}

const localMailSchema = new Schema<LocalMailFields>({
  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
    index: true,
  },
  smtpId: {
    type: Schema.Types.ObjectId,
    ref: "SmtpSettings",
    index: true,
  },
  folder: { type: String, enum: ["sent", "drafts", "trash"], default: "drafts" },
  fromName: { type: String, default: "" },
  fromEmail: { type: String, default: "" },
  to: { type: String, default: "" },
  subject: { type: String, default: "" },
  html: { type: String, default: "" },
  text: { type: String, default: "" },
  attachments: [
    {
      filename: { type: String, default: "" },
      contentType: { type: String, default: "application/octet-stream" },
      content: { type: Buffer, default: Buffer.alloc(0) },
      cid: { type: String, default: "" },
      inline: { type: Boolean, default: false },
    },
  ],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

if (mongoose.models.LocalMail) {
  mongoose.deleteModel("LocalMail");
}
const LocalMail = mongoose.model<LocalMailFields>("LocalMail", localMailSchema);

export default LocalMail;
