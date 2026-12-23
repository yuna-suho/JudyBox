import mongoose, { Schema, type HydratedDocument, type Model, type Types } from "mongoose";

export interface ContactFields {
  name: string;
  email: string;
  owner: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type ContactDocument = HydratedDocument<ContactFields>;

const contactSchema = new Schema<ContactFields>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  owner: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

contactSchema.index({ owner: 1, email: 1 }, { unique: true });

contactSchema.pre("save", function (this: ContactDocument) {
  this.updatedAt = new Date();
});

const Contact =
  (mongoose.models.Contact as Model<ContactFields> | undefined) ||
  mongoose.model<ContactFields>("Contact", contactSchema);

export default Contact;
