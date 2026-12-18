import bcrypt from "bcryptjs";
import mongoose, { Schema, type HydratedDocument, type Model } from "mongoose";
import type { UserRole } from "@/types";

export interface UserFields {
  username: string;
  email?: string;
  password: string;
  role: UserRole;
}

export type UserDocument = HydratedDocument<UserFields>;

export interface UserModel extends Model<UserFields> {
  ensureAdmin(): Promise<void>;
}

const userSchema = new Schema<UserFields, UserModel>({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  email: {
    type: String,
    unique: true,
    sparse: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
    select: false,
  },
  role: {
    type: String,
    enum: ["admin", "user"],
    default: "user",
  },
});

userSchema.statics.ensureAdmin = async function ensureAdmin(this: UserModel) {
  await this.updateMany(
    { role: { $exists: false } },
    { $set: { role: "user" } },
  );
  const hasAdmin = await this.exists({ role: "admin" });
  if (hasAdmin) {
    return;
  }
  const first = await this.findOne().sort({ _id: 1 });
  if (!first) {
    return;
  }
  await this.updateOne({ _id: first._id }, { $set: { role: "admin" } });
};

userSchema.pre("save", async function (this: UserDocument) {
  if (!this.isModified("password")) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.set("toJSON", {
  transform(_doc, ret) {
    const rest = { ...ret };
    Reflect.deleteProperty(rest, "password");
    return rest;
  },
});

const User =
  (mongoose.models.User as UserModel | undefined) ||
  mongoose.model<UserFields, UserModel>("User", userSchema);

export default User;
