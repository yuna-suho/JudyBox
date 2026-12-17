const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const Schema = mongoose.Schema;

const userSchema = new Schema({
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

userSchema.statics.ensureAdmin = async function ensureAdmin() {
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

userSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.set("toJSON", {
  transform(_doc, ret) {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
